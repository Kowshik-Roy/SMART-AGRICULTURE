import asyncio
import io
import sys
from pathlib import Path
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from main import health_check, model_info, predictor
from services.image_validation import validate_image_bytes


def test_health():
    data = health_check()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True


def test_model_info():
    data = model_info()
    assert len(data["rice_classes"]) == 5


def test_invalid_file_format():
    ok, msg, img = validate_image_bytes(b"not an image", filename="note.txt", content_type="text/plain")
    assert ok is False
    assert img is None


def test_blurry_image_rejected():
    img = Image.new("RGB", (224, 224), color=(50, 150, 50))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    ok, msg, bgr = validate_image_bytes(buf.getvalue(), filename="blurry.jpg", content_type="image/jpeg")
    assert ok is False
    assert "blurry" in msg.lower()


def test_sharp_image_prediction():
    rng = np.random.default_rng(42)
    arr = rng.integers(0, 255, (224, 224, 3), dtype=np.uint8)
    img = Image.fromarray(arr)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    ok, msg, bgr = validate_image_bytes(buf.getvalue(), filename="leaf.jpg", content_type="image/jpeg")
    assert ok is True and bgr is not None
    data = predictor.predict(bgr)
    assert "status" in data
    assert "model_version" in data


if __name__ == "__main__":
    test_health()
    test_model_info()
    test_invalid_file_format()
    test_blurry_image_rejected()
    test_sharp_image_prediction()
    print("ALL_API_TESTS_PASSED")
