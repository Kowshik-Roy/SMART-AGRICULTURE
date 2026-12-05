#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
স্মার্ট কৃষি পরিকল্পনা - Flask Web Server (Commercial 3D Agriculture Platform)
Serves the responsive 3D Web Dashboard from `web/` and exposes all REST APIs backed by
SQLite (`farming.db`), JSON datasets, and existing `feature_1..feature_10` business logic.
"""

from pathlib import Path
from flask import Flask, Response, jsonify, request, send_from_directory, stream_with_context
from main_webview import CropAssistantAPI

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "web"

app = Flask(__name__, static_folder=str(WEB_DIR), static_url_path="")
app.config["JSON_AS_ASCII"] = False
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0
api = CropAssistantAPI()


@app.after_request
def add_no_cache_headers(response):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    return response


@app.route("/")
def index():
    return send_from_directory(str(WEB_DIR), "index.html")


@app.route("/<path:filename>")
def static_files(filename):
    return send_from_directory(str(WEB_DIR), filename)


@app.get("/api/health")
def api_health():
    return jsonify({"status": "ok", "framework": "flask", "app": "Smart Farming Bangladesh"})


# --- Core Dashboard & Aggregated Telemetry ---
@app.get("/api/dashboard-summary")
def api_dashboard_summary():
    return jsonify(api.get_full_dashboard_summary())


@app.get("/api/districts")
def api_get_districts():
    division = request.args.get("division", "")
    return jsonify(api.get_districts(division))


@app.get("/api/reminders")
def api_get_reminders():
    return jsonify(api.get_reminders())


@app.post("/api/reminders")
def api_add_reminder():
    d = request.get_json(silent=True) or {}
    return jsonify(api.add_reminder(d.get("title", ""), d.get("date", ""), d.get("time", "08:00")))


@app.delete("/api/reminders/<int:rid>")
def api_delete_reminder(rid):
    return jsonify(api.delete_reminder(rid))


@app.post("/api/suggestions")
def api_suggestions():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.get_suggestions(
            d.get("division", ""), d.get("district", ""), d.get("soil", ""), d.get("season", "")
        )
    )


@app.get("/api/weather")
def api_weather():
    return jsonify(api.get_weather())


@app.get("/api/market-prices")
def api_market_prices():
    return jsonify(api.get_market_prices())


@app.get("/api/offices")
def api_offices():
    return jsonify(api.get_nearby_offices())


@app.get("/api/diseases")
def api_diseases():
    return jsonify(api.get_disease_info())


@app.post("/api/profit")
def api_profit():
    d = request.get_json(silent=True) or {}
    return jsonify(api.calculate_profit(float(d.get("income", 0)), float(d.get("cost", 0))))


@app.post("/api/search-crop")
def api_search_crop():
    d = request.get_json(silent=True) or {}
    return jsonify(api.search_crop(d.get("query", "")))


@app.post("/api/crop-guide")
def api_crop_guide():
    d = request.get_json(silent=True) or {}
    return jsonify(api.get_crop_guide(d.get("guide_key", "rice")))


# --- 1. Production Tracking ---
@app.get("/api/production")
def api_get_production():
    return jsonify(api.get_production())


@app.post("/api/production")
def api_add_production():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.add_production(d.get("crop", ""), d.get("field_area", 0), d.get("yield_kg", 0), d.get("notes", ""))
    )


# --- 2. Farmer Profile ---
@app.get("/api/farmers")
def api_get_farmers():
    return jsonify(api.get_farmers())


@app.post("/api/farmers")
def api_add_farmer():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.add_farmer(
            d.get("name", ""), d.get("phone", ""), d.get("division", ""),
            d.get("district", ""), d.get("land_area", 0), d.get("experience", 0)
        )
    )


# --- 3. Land Mapping ---
@app.get("/api/land-plots")
def api_get_land():
    return jsonify(api.get_land_plots())


@app.post("/api/land-plots")
def api_add_land():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.add_land_plot(
            d.get("name", ""), d.get("area", 0), d.get("location", ""),
            d.get("soil_type", ""), d.get("current_crop", "")
        )
    )


# --- 4. Fertilizer Calculator ---
@app.post("/api/fertilizer")
def api_fertilizer():
    d = request.get_json(silent=True) or {}
    return jsonify(api.calculate_fertilizer(d.get("crop", "ধান"), d.get("area", 0), d.get("unit", "decimal")))


# --- 5. Machinery Rental ---
@app.get("/api/machinery")
def api_get_machinery():
    return jsonify(api.get_machinery())


@app.post("/api/machinery")
def api_add_machinery():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.add_machinery_rental(
            d.get("machine", ""), d.get("days", 1), d.get("renter", ""),
            d.get("contact", ""), d.get("location", "")
        )
    )


# --- 6. Seeds & Equipment Directory ---
@app.post("/api/seeds/search")
def api_search_seeds():
    d = request.get_json(silent=True) or {}
    return jsonify(api.get_seeds_directory(d.get("query", ""), d.get("search_by", "all")))


@app.post("/api/seeds/add")
def api_add_seed_store():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.add_seed_store(
            d.get("name", ""), d.get("store_type", "বীজ সরবরাহকারী"), d.get("products", ""),
            d.get("division", ""), d.get("district", ""), d.get("location", ""), d.get("phone", "")
        )
    )


# --- 7. Loan Checker ---
@app.post("/api/loan-check")
def api_loan_check():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.check_loan(d.get("age", 0), d.get("land_area", 0), d.get("experience", 0), d.get("previous_loans", 0))
    )


# --- 8. Crop Rotation ---
@app.get("/api/rotations")
def api_get_rotations():
    return jsonify(api.get_rotations())


@app.post("/api/rotations")
def api_add_rotation():
    d = request.get_json(silent=True) or {}
    return jsonify(api.add_rotation_plan(d.get("field_name", ""), d.get("plan_name", ""), d.get("start_year", 2026)))


# --- 9. Video Library ---
@app.post("/api/videos")
def api_get_videos():
    d = request.get_json(silent=True) or {}
    return jsonify(api.get_videos(d.get("category", "সব")))


@app.post("/api/videos/add")
def api_add_video():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.add_video(d.get("title", ""), d.get("category", ""), d.get("duration", ""), d.get("url", ""), d.get("channel", ""))
    )


# --- 10. Report Export ---
@app.post("/api/report")
def api_report():
    d = request.get_json(silent=True) or {}
    return jsonify(api.generate_report(d.get("report_type", "farming"), d.get("params", {})))


# --- 11. AI Rice Plant Disease Detection ---
@app.post("/api/detect-disease")
def api_detect_disease():
    up = request.files.get("file")
    if not up:
        return jsonify({"success": False, "error": "কোনো ছবি পাওয়া যায়নি।"}), 400
    file_bytes = up.read()
    farmer_name = request.form.get("farmer_name", "স্মার্ট কৃষক")
    res = api.detect_rice_disease(
        file_bytes, filename=up.filename or "leaf.jpg", content_type=up.content_type or "", farmer_name=farmer_name
    )
    status_code = 200 if res.get("success") or res.get("status") in ("non_plant_rejected", "invalid_image") else 503
    if res.get("status") == "invalid_image":
        status_code = 400
    return jsonify(res), status_code


@app.get("/api/disease-history")
def api_disease_history():
    return jsonify(api.get_disease_history())


# --- 12. Gemini AI Agricultural Advisor & Vision (.env Server-Side Key Only) ---
@app.get("/api/gemini/status")
def api_gemini_status():
    return jsonify(api.get_gemini_status())


@app.post("/api/gemini/ask")
def api_gemini_ask():
    d = request.get_json(silent=True) or {}
    res = api.ask_gemini_advisor(
        d.get("question", ""),
        context=d.get("context") or {},
        history=d.get("history") or [],
        previous_interaction_id=d.get("previous_interaction_id"),
    )
    return jsonify(res), (200 if res.get("success") else 400)


@app.post("/api/gemini/ask-stream")
def api_gemini_ask_stream():
    d = request.get_json(silent=True) or {}
    gen = api.stream_gemini_advisor(
        d.get("question", ""),
        context=d.get("context") or {},
        history=d.get("history") or [],
        previous_interaction_id=d.get("previous_interaction_id"),
    )
    return Response(stream_with_context(gen), mimetype="application/x-ndjson")


@app.post("/api/gemini/vision")
def api_gemini_vision():
    up = request.files.get("file")
    if not up:
        return jsonify({"success": False, "error": "কোনো ছবি পাওয়া যায়নি।"}), 400
    res = api.analyze_leaf_with_gemini(
        up.read(), mime_type=up.content_type or "image/jpeg", note=request.form.get("note", "")
    )
    return jsonify(res), (200 if res.get("success") else 400)


if __name__ == "__main__":
    print("=" * 68)
    print("🌾 স্মার্ট কৃষি পরিকল্পনা — Flask 3D Smart Agriculture Platform")
    print("👉 ব্রাউজারে খুলুন: http://127.0.0.1:8080")
    print("=" * 68)
    app.run(host="127.0.0.1", port=8080, debug=False, threaded=True)
