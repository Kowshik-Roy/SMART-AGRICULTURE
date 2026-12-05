from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse

from services.image_validation import validate_image_bytes
from services.prediction import MODEL_VERSION, RiceDiseasePredictor

app = FastAPI(
    title="Rice Plant Disease Detection AI Service",
    version=MODEL_VERSION,
    description="FastAPI microservice for Rice Plant Disease Detection using ONNX & OpenCV",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

predictor = RiceDiseasePredictor()


@app.get("/", response_class=HTMLResponse)
def web_dashboard():
    return """<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AI Rice Disease Detection | ধানের রোগ শনাক্তকরণ</title>
<style>
  body { font-family: 'Segoe UI', sans-serif; background: #f1f8e9; margin: 0; padding: 20px; color: #1b5e20; }
  .card { max-width: 760px; margin: auto; background: #fff; border-radius: 14px; padding: 24px; box-shadow: 0 6px 20px rgba(0,0,0,0.08); }
  h1 { margin-top: 0; font-size: 24px; text-align: center; color: #1b5e20; }
  .drop { border: 2px dashed #4caf50; border-radius: 10px; padding: 28px; text-align: center; background: #f9fbe7; cursor: pointer; }
  .btn { background: #2e7d32; color: #fff; border: none; padding: 12px 22px; border-radius: 8px; font-size: 16px; cursor: pointer; margin-top: 14px; }
  .btn:hover { background: #1b5e20; }
  #preview { max-width: 100%; max-height: 280px; margin-top: 14px; border-radius: 8px; display: none; }
  #result { margin-top: 18px; padding: 16px; border-radius: 10px; background: #e8f5e9; display: none; }
</style>
</head>
<body>
<div class="card">
  <h1>🌾 AI Rice Plant Disease Detection | ধানের পাতার রোগ শনাক্তকরণ</h1>
  <div class="drop" onclick="document.getElementById('fileInput').click()">
    <p>📷 ধানের পাতার ছবি আপলোড করুন বা এখানে ক্লিক করুন (JPG, PNG, WEBP)</p>
    <input type="file" id="fileInput" accept="image/*" capture="environment" style="display:none" onchange="previewFile(event)">
    <img id="preview" />
  </div>
  <div style="text-align:center">
    <button class="btn" onclick="predict()">🔍 Detect Disease | রোগ শনাক্ত করুন</button>
    <button class="btn" style="background:#ef6c00" onclick="window.print()">📄 Print / Save Report</button>
  </div>
  <div id="result"></div>
</div>
<script>
let selectedFile = null;
function previewFile(e) {
  selectedFile = e.target.files[0];
  if (!selectedFile) return;
  const img = document.getElementById('preview');
  img.src = URL.createObjectURL(selectedFile);
  img.style.display = 'inline-block';
}
async function predict() {
  if (!selectedFile) { alert('Please select an image first.'); return; }
  const resDiv = document.getElementById('result');
  resDiv.style.display = 'block';
  resDiv.innerHTML = 'Analyzing...';
  const fd = new FormData();
  fd.append('file', selectedFile);
  const r = await fetch('/predict', { method: 'POST', body: fd });
  const d = await r.json();
  if (!d.success) {
    resDiv.innerHTML = `<b style="color:#c62828">⚠️ ${d.error || d.status}</b>`;
    return;
  }
  resDiv.innerHTML = `
    <h3>✅ ${d.disease} (${d.disease_bn})</h3>
    <p><b>Confidence:</b> ${(d.confidence * 100).toFixed(1)}% <i>(AI estimate, not a confirmed diagnosis)</i></p>
    ${d.warning ? `<p style="color:#e65100"><b>⚠️ Warning:</b> ${d.warning}</p>` : ''}
    <p><b>বাংলা পরামর্শ:</b> ${d.advice?.bn || ''}</p>
    <p><b>Expert Note:</b> ${d.advice?.en || ''}</p>
    <p><small>Model: ${d.model_version} | DAE Helpline: 16123</small></p>
  `;
}
</script>
</body>
</html>"""


@app.get("/health")
def health_check():
    return {
        "status": "ok" if predictor.model_loaded else "degraded",
        "model_loaded": predictor.model_loaded,
        "plant_guard_loaded": predictor.guard_loaded,
        "model_version": MODEL_VERSION,
    }


@app.get("/model-info")
def model_info():
    rice_classes = [
        v for v in predictor.labels.values() if v.get("crop") == "rice"
    ]
    return {
        "model_version": MODEL_VERSION,
        "model_loaded": predictor.model_loaded,
        "plant_guard_loaded": predictor.guard_loaded,
        "total_classes": len(predictor.labels),
        "rice_classes": rice_classes,
    }


@app.post("/predict")
async def predict_disease(file: UploadFile = File(...)):
    file_bytes = await file.read()
    is_valid, err_msg, bgr_img = validate_image_bytes(
        file_bytes,
        filename=file.filename or "",
        content_type=file.content_type or "",
    )
    if not is_valid or bgr_img is None:
        return JSONResponse(
            status_code=400,
            content={
                "success": False,
                "status": "invalid_image",
                "error": err_msg,
                "model_version": MODEL_VERSION,
            },
        )

    result = predictor.predict(bgr_img)
    if not result.get("success") and result.get("status") == "model_missing":
        return JSONResponse(status_code=503, content=result)
    return result
