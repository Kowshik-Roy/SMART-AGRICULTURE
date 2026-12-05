import io
import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp", "image/bmp"}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
BLUR_THRESHOLD = 45.0  # Laplacian variance threshold


def validate_image_bytes(
    file_bytes: bytes,
    filename: str = "",
    content_type: str = "",
    max_size_bytes: int = MAX_FILE_SIZE_BYTES,
) -> tuple[bool, str, np.ndarray | None]:
    """
    Validate uploaded image bytes:
    1. File size check
    2. Extension / MIME type check
    3. Decode with PIL & OpenCV
    4. Blur detection using Laplacian variance
    Returns (is_valid, error_message, bgr_image_or_None)
    """
    if not file_bytes:
        return False, "Empty file uploaded.", None

    if len(file_bytes) > max_size_bytes:
        mb = max_size_bytes / (1024 * 1024)
        return False, f"Image exceeds maximum allowed size of {mb:.1f} MB.", None

    if filename:
        ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        if ext and ext not in ALLOWED_EXTENSIONS:
            return False, f"Unsupported file extension '{ext}'. Allowed: JPG, PNG, WEBP, BMP.", None

    if content_type and content_type.lower() not in ALLOWED_CONTENT_TYPES:
        return False, f"Unsupported content type '{content_type}'.", None

    try:
        pil_img = Image.open(io.BytesIO(file_bytes))
        pil_img.verify()
        pil_img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    except (UnidentifiedImageError, Exception) as exc:
        return False, f"Invalid or corrupted image file: {exc}", None

    rgb_np = np.array(pil_img)
    if rgb_np.shape[0] < 64 or rgb_np.shape[1] < 64:
        return False, "Image resolution is too small (minimum 64x64 pixels).", None

    bgr_img = cv2.cvtColor(rgb_np, cv2.COLOR_RGB2BGR)

    # Blur check
    gray = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2GRAY)
    lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    if lap_var < BLUR_THRESHOLD:
        return (
            False,
            f"Image is too blurry (sharpness={lap_var:.1f} < {BLUR_THRESHOLD}). Please upload a clearer photo.",
            None,
        )

    return True, "ok", bgr_img
