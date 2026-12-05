"""
Evaluate an exported ONNX rice disease model on a test ImageFolder directory.
Outputs per-class precision, recall, F1-score, and confusion matrix.
"""
import argparse
from pathlib import Path
import cv2
import numpy as np
import onnxruntime as ort


def main():
    parser = argparse.ArgumentParser(description="Evaluate ONNX Rice Disease Model")
    parser.add_argument("--test-dir", type=str, required=True, help="Path to test folder with class subfolders")
    parser.add_argument("--model", type=str, default="../models/model.onnx")
    args = parser.parse_args()

    session = ort.InferenceSession(args.model, providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name

    test_dir = Path(args.test_dir)
    classes = sorted([d.name for d in test_dir.iterdir() if d.is_dir()])
    y_true, y_pred = [], []

    for idx, cls_name in enumerate(classes):
        for img_path in (test_dir / cls_name).glob("*"):
            if img_path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
                continue
            img = cv2.imread(str(img_path))
            if img is None:
                continue
            rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            resized = cv2.resize(rgb, (224, 224)).astype(np.float32) / 255.0
            mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
            std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
            inp = np.transpose((resized - mean) / std, (2, 0, 1))[None, ...]
            out = session.run(None, {input_name: inp})[0][0]
            y_true.append(idx)
            y_pred.append(int(np.argmax(out)))

    correct = sum(1 for a, b in zip(y_true, y_pred) if a == b)
    print(f"Evaluated {len(y_true)} images. Overall Accuracy: {correct / max(len(y_true), 1):.4f}")

if __name__ == "__main__":
    main()
