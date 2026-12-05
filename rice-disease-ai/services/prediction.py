import json
import os
from pathlib import Path
import numpy as np
import onnxruntime as ort

from services.preprocessing import preprocess_bgr_image

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "models" / "model.onnx"
PLANT_GUARD_PATH = BASE_DIR / "models" / "plant_guard_model.onnx"
LABELS_PATH = BASE_DIR / "data" / "labels.json"
GUIDELINES_PATH = BASE_DIR / "data" / "guidelines_bn.json"

MODEL_VERSION = "1.0.0-onnx"
LOW_CONFIDENCE_THRESHOLD = 0.55
PLANT_GUARD_THRESHOLD = 0.50


def _softmax(logits: np.ndarray) -> np.ndarray:
    e = np.exp(logits - np.max(logits))
    return e / e.sum()


class RiceDiseasePredictor:
    def __init__(self) -> None:
        self.model_loaded = False
        self.guard_loaded = False
        self.session: ort.InferenceSession | None = None
        self.guard_session: ort.InferenceSession | None = None
        self.labels: dict = {}
        self.guidelines: dict = {}
        self._load_resources()

    def _load_resources(self) -> None:
        if LABELS_PATH.exists():
            with open(LABELS_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.labels = data.get("labels", {})

        if GUIDELINES_PATH.exists():
            with open(GUIDELINES_PATH, "r", encoding="utf-8") as f:
                self.guidelines = json.load(f)

        if MODEL_PATH.exists():
            self.session = ort.InferenceSession(
                str(MODEL_PATH), providers=["CPUExecutionProvider"]
            )
            self.model_loaded = True

        if PLANT_GUARD_PATH.exists():
            self.guard_session = ort.InferenceSession(
                str(PLANT_GUARD_PATH), providers=["CPUExecutionProvider"]
            )
            self.guard_loaded = True

    def _is_nchw(self, session: ort.InferenceSession) -> bool:
        shape = session.get_inputs()[0].shape
        # e.g. [1, 3, 224, 224] -> NCHW; [1, 224, 224, 3] -> NHWC
        if len(shape) == 4 and shape[1] == 3:
            return True
        return False

    def check_is_plant(self, bgr_img: np.ndarray) -> tuple[bool, float]:
        if not self.guard_loaded or self.guard_session is None:
            return True, 1.0
        inp_shape = self.guard_session.get_inputs()[0].shape
        if len(inp_shape) != 4:
            # Guard model expects non-image feature vector; skip image-based guard
            return True, 1.0
        nchw = self._is_nchw(self.guard_session)
        inp = preprocess_bgr_image(bgr_img, (224, 224), nchw=nchw)
        input_name = self.guard_session.get_inputs()[0].name
        outputs = self.guard_session.run(None, {input_name: inp})[0][0]
        probs = _softmax(outputs) if (outputs.min() < 0 or outputs.max() > 1.0) else outputs
        if len(probs) >= 2:
            # Index 1 is typically 'plant' or 'leaf'
            plant_prob = float(probs[1])
            return plant_prob >= PLANT_GUARD_THRESHOLD, plant_prob
        return True, 1.0

    def predict(self, bgr_img: np.ndarray) -> dict:
        if not self.model_loaded or self.session is None:
            return {
                "success": False,
                "status": "model_missing",
                "error": "Trained AI model (models/model.onnx) is not available.",
                "model_version": MODEL_VERSION,
            }

        is_plant, plant_prob = self.check_is_plant(bgr_img)
        if not is_plant:
            return {
                "success": False,
                "status": "non_plant_rejected",
                "error": "The uploaded image does not appear to be a plant or rice leaf. Please upload a clear rice leaf photo.",
                "plant_confidence": round(plant_prob, 4),
                "model_version": MODEL_VERSION,
            }

        nchw = self._is_nchw(self.session)
        inp = preprocess_bgr_image(bgr_img, (224, 224), nchw=nchw)
        input_name = self.session.get_inputs()[0].name
        raw_out = self.session.run(None, {input_name: inp})[0][0]
        probs = _softmax(raw_out) if (raw_out.min() < 0 or raw_out.max() > 1.0) else raw_out

        # Focus on rice classes (indices 51..55 in 61-class model) if model has 61 outputs,
        # otherwise use argmax over all classes
        top_idx = int(np.argmax(probs))
        top_conf = float(probs[top_idx])

        label_info = self.labels.get(str(top_idx), {})
        class_key = label_info.get("class", f"class_{top_idx}")
        disease_en = label_info.get("en", class_key)
        disease_bn = label_info.get("bn", disease_en)
        crop = label_info.get("crop", "unknown")

        status = "prediction_available"
        warning = None
        if top_conf < LOW_CONFIDENCE_THRESHOLD:
            status = "low_confidence"
            warning = (
                "Prediction confidence is low. Please consult an agricultural expert "
                "or upload a clearer close-up photo of the rice leaf."
            )
        elif crop != "rice":
            status = "non_rice_warning"
            warning = (
                f"Detected '{disease_en}' (non-rice crop). If this is a rice leaf, "
                "please retake the photo in better lighting."
            )

        guide = self.guidelines.get(class_key, {})
        advice_bn = (
            guide.get("summary_bn")
            or guide.get("treatment_bn")
            or "সঠিক পরামর্শের জন্য নিকটস্থ কৃষি কর্মকর্তার সাথে যোগাযোগ করুন।"
        )

        return {
            "success": True,
            "class_key": class_key,
            "disease": disease_en,
            "disease_bn": disease_bn,
            "crop": crop,
            "confidence": round(top_conf, 4),
            "status": status,
            "warning": warning,
            "model_version": MODEL_VERSION,
            "advice": {
                "en": "Consult an agricultural expert (DAE/BRRI) for field confirmation.",
                "bn": advice_bn,
            },
            "guidelines": guide if isinstance(guide, dict) else {},
        }
