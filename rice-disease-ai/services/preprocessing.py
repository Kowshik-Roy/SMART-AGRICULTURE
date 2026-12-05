import cv2
import numpy as np


def preprocess_bgr_image(
    bgr_img: np.ndarray,
    target_size: tuple[int, int] = (224, 224),
    nchw: bool = True,
) -> np.ndarray:
    """
    Convert BGR OpenCV image to normalized float32 tensor for ONNX inference.
    """
    rgb_img = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2RGB)
    resized = cv2.resize(rgb_img, target_size, interpolation=cv2.INTER_AREA)
    arr = resized.astype(np.float32) / 255.0
    # ImageNet normalization
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    arr = (arr - mean) / std
    if nchw:
        arr = np.transpose(arr, (2, 0, 1))  # (C, H, W)
    return np.expand_dims(arr, axis=0)  # (1, C, H, W) or (1, H, W, C)
