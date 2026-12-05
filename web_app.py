#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
স্মার্ট কৃষি পরিকল্পনা - Pure Web Server (Browser Mode)
Serves the 3D Web Dashboard and exposes all 10 Features + CropAssistantAPI over HTTP.
"""

from pathlib import Path
from bottle import Bottle, static_file, request
from main_webview import CropAssistantAPI

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "web"
app = Bottle()
api = CropAssistantAPI()


@app.route("/")
def index():
    return static_file("index.html", root=str(WEB_DIR))


@app.route("/<filename:path>")
def static_files(filename):
    return static_file(filename, root=str(WEB_DIR))


# --- Core Dashboard APIs ---
@app.post("/api/suggestions")
def api_suggestions():
    d = request.json or {}
    return api.get_suggestions(d.get("division", ""), d.get("district", ""), d.get("soil", ""), d.get("season", ""))


@app.get("/api/weather")
def api_weather():
    return api.get_weather()


@app.get("/api/market-prices")
def api_market_prices():
    return api.get_market_prices()


@app.get("/api/offices")
def api_offices():
    return api.get_nearby_offices()


@app.get("/api/diseases")
def api_diseases():
    return api.get_disease_info()


@app.post("/api/profit")
def api_profit():
    d = request.json or {}
    return api.calculate_profit(float(d.get("income", 0)), float(d.get("cost", 0)))


@app.post("/api/search-crop")
def api_search_crop():
    d = request.json or {}
    return api.search_crop(d.get("query", ""))


@app.post("/api/crop-guide")
def api_crop_guide():
    d = request.json or {}
    return api.get_crop_guide(d.get("guide_key", "rice"))


# --- 1. Production Tracking ---
@app.get("/api/production")
def api_get_production():
    return api.get_production()


@app.post("/api/production")
def api_add_production():
    d = request.json or {}
    return api.add_production(d.get("crop", ""), d.get("field_area", 0), d.get("yield_kg", 0), d.get("notes", ""))


# --- 2. Farmer Profile ---
@app.get("/api/farmers")
def api_get_farmers():
    return api.get_farmers()


@app.post("/api/farmers")
def api_add_farmer():
    d = request.json or {}
    return api.add_farmer(
        d.get("name", ""), d.get("phone", ""), d.get("division", ""),
        d.get("district", ""), d.get("land_area", 0), d.get("experience", 0)
    )


# --- 3. Land Mapping ---
@app.get("/api/land-plots")
def api_get_land():
    return api.get_land_plots()


@app.post("/api/land-plots")
def api_add_land():
    d = request.json or {}
    return api.add_land_plot(
        d.get("name", ""), d.get("area", 0), d.get("location", ""),
        d.get("soil_type", ""), d.get("current_crop", "")
    )


# --- 4. Fertilizer Calculator ---
@app.post("/api/fertilizer")
def api_fertilizer():
    d = request.json or {}
    return api.calculate_fertilizer(d.get("crop", "ধান"), d.get("area", 0), d.get("unit", "decimal"))


# --- 5. Machinery Rental ---
@app.get("/api/machinery")
def api_get_machinery():
    return api.get_machinery()


@app.post("/api/machinery")
def api_add_machinery():
    d = request.json or {}
    return api.add_machinery_rental(
        d.get("machine", ""), d.get("days", 1), d.get("renter", ""),
        d.get("contact", ""), d.get("location", "")
    )


# --- 6. Seeds & Equipment Directory ---
@app.post("/api/seeds/search")
def api_search_seeds():
    d = request.json or {}
    return api.get_seeds_directory(d.get("query", ""), d.get("search_by", "all"))


@app.post("/api/seeds/add")
def api_add_seed_store():
    d = request.json or {}
    return api.add_seed_store(
        d.get("name", ""), d.get("store_type", "বীজ সরবরাহকারী"), d.get("products", ""),
        d.get("division", ""), d.get("district", ""), d.get("location", ""), d.get("phone", "")
    )


# --- 7. Loan Checker ---
@app.post("/api/loan-check")
def api_loan_check():
    d = request.json or {}
    return api.check_loan(d.get("age", 0), d.get("land_area", 0), d.get("experience", 0), d.get("previous_loans", 0))


# --- 8. Crop Rotation ---
@app.get("/api/rotations")
def api_get_rotations():
    return api.get_rotations()


@app.post("/api/rotations")
def api_add_rotation():
    d = request.json or {}
    return api.add_rotation_plan(d.get("field_name", ""), d.get("plan_name", ""), d.get("start_year", 2026))


# --- 9. Video Library ---
@app.post("/api/videos")
def api_get_videos():
    d = request.json or {}
    return api.get_videos(d.get("category", "সব"))


@app.post("/api/videos/add")
def api_add_video():
    d = request.json or {}
    return api.add_video(d.get("title", ""), d.get("category", ""), d.get("duration", ""), d.get("url", ""), d.get("channel", ""))


# --- Dashboard Summary, Districts & SQLite Reminders ---
@app.get("/api/dashboard-summary")
def api_dashboard_summary():
    return api.get_full_dashboard_summary()


@app.get("/api/districts")
def api_get_districts():
    div = request.query.get("division", "")
    return api.get_districts(div)


@app.get("/api/reminders")
def api_get_reminders():
    return api.get_reminders()


@app.post("/api/reminders")
def api_add_reminder():
    d = request.json or {}
    return api.add_reminder(d.get("title", ""), d.get("date", ""), d.get("time", "08:00"))


@app.delete("/api/reminders/<rid:int>")
def api_delete_reminder(rid):
    return api.delete_reminder(rid)


# --- 10. Report Export ---
@app.post("/api/report")
def api_report():
    d = request.json or {}
    return api.generate_report(d.get("report_type", "farming"), d.get("params", {}))


# --- 11. AI Rice Plant Disease Detection ---
@app.post("/api/detect-disease")
def api_detect_disease():
    up = request.files.get("file")
    if not up:
        return {"success": False, "error": "কোনো ছবি পাওয়া যায়নি।"}
    return api.detect_rice_disease(
        up.file.read(), filename=up.filename or "leaf.jpg", content_type=up.content_type or ""
    )


@app.get("/api/disease-history")
def api_disease_history():
    return api.get_disease_history()


# --- 12. Gemini AI Agricultural Advisor ---
@app.get("/api/gemini/status")
def api_gemini_status():
    return api.get_gemini_status()


@app.post("/api/gemini/key")
def api_gemini_save_key():
    d = request.json or {}
    return api.save_gemini_api_key(d.get("api_key", ""))


@app.post("/api/gemini/ask")
def api_gemini_ask():
    d = request.json or {}
    return api.ask_gemini_advisor(
        d.get("question", ""), context=d.get("context") or {}, previous_interaction_id=d.get("previous_interaction_id")
    )


if __name__ == "__main__":
    print("=" * 60)
    print("🌐 স্মার্ট কৃষি পরিকল্পনা - 3D Web App চালু হচ্ছে...")
    print("👉 ব্রাউজারে খুলুন: http://localhost:8080")
    print("=" * 60)
    app.run(host="127.0.0.1", port=8080, debug=False)
