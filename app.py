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
    division = request.args.get("division", "")
    return jsonify(api.get_full_dashboard_summary(division=division))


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
    division = request.args.get("division", "ঢাকা")
    return jsonify(api.get_weather(division=division))


@app.get("/api/market-prices")
def api_market_prices():
    return jsonify(api.get_market_prices())


@app.get("/api/offices")
def api_offices():
    division = request.args.get("division", "")
    district = request.args.get("district", "")
    return jsonify(api.get_nearby_offices(division=division, district=district))


@app.get("/api/diseases")
def api_diseases():
    return jsonify(api.get_disease_info())


@app.post("/api/profit")
def api_profit():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.calculate_profit(
            income=float(d.get("income", 0) or 0),
            cost=float(d.get("cost", 0) or 0),
            cost_items=d.get("cost_items"),
            yield_maund=float(d.get("yield_maund", 0) or 0),
            price_per_maund=float(d.get("price_per_maund", 0) or 0),
            area_bigha=float(d.get("area_bigha", 1) or 1),
        )
    )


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
        api.add_production(
            d.get("crop", ""),
            d.get("field_area", 0),
            d.get("yield_kg", 0),
            d.get("notes", ""),
            season=d.get("season", "বোরো"),
            year=d.get("year"),
        )
    )


@app.post("/api/production/ai-analyze")
def api_production_ai_analyze():
    d = request.get_json(silent=True) or {}
    res = api.analyze_production_with_gemini(division=d.get("division", "বাংলাদেশ"))
    return jsonify(res), (200 if res.get("success") else 400)


@app.delete("/api/production/<int:rid>")
def api_delete_production(rid):
    return jsonify(api.delete_production(rid))


# --- 2. Farmer Profile & Community Chat (Voice + Text) ---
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


@app.get("/api/community/messages")
def api_get_community_messages():
    district = request.args.get("district", "")
    return jsonify(api.get_community_messages(district=district))


@app.post("/api/community/messages")
def api_add_community_message():
    d = request.get_json(silent=True) or {}
    res = api.add_community_message(
        d.get("sender_name", ""),
        district=d.get("district", "বাংলাদেশ"),
        topic=d.get("topic", "মাঠের সমস্যা"),
        message_text=d.get("message_text", ""),
        audio_b64=d.get("audio_b64", ""),
        audio_mime=d.get("audio_mime", ""),
    )
    return jsonify(res), (200 if res.get("success") else 400)


@app.post("/api/community/ai-reply")
def api_community_ai_reply():
    d = request.get_json(silent=True) or {}
    res = api.ask_community_ai_reply(d.get("question", ""), district=d.get("district", "বাংলাদেশ"))
    return jsonify(res), (200 if res.get("success") else 400)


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
            d.get("soil_type", ""), d.get("current_crop", ""),
            elevation=d.get("elevation", "মাঝারি জমি"),
            irrigation_source=d.get("irrigation_source", "নলকূপ"),
        )
    )


@app.post("/api/land-plots/ai-advice")
def api_land_ai_advice():
    d = request.get_json(silent=True) or {}
    res = api.ask_land_ai_planner(
        question=d.get("question", ""),
        division=d.get("division", "ঢাকা"),
        district=d.get("district", ""),
    )
    return jsonify(res), (200 if res.get("success") else 400)


@app.delete("/api/land-plots/<int:pid>")
def api_delete_land(pid):
    return jsonify(api.delete_land_plot(pid))


# --- 4. Fertilizer & Pesticide Calculator ---
@app.post("/api/fertilizer")
def api_fertilizer():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.calculate_fertilizer(
            d.get("crop", "ধান"),
            d.get("area", 0),
            d.get("unit", "decimal"),
            soil_type=d.get("soil_type", ""),
        )
    )


@app.post("/api/fertilizer/ai-advice")
def api_fertilizer_ai_advice():
    d = request.get_json(silent=True) or {}
    res = api.get_fertilizer_ai_prescription(
        d.get("crop", "ধান"),
        d.get("area", 1),
        unit=d.get("unit", "bigha"),
        soil_type=d.get("soil_type", "দোআঁশ"),
        crop_stage=d.get("crop_stage", "রোপণ/প্রাথমিক"),
        symptoms=d.get("symptoms", ""),
    )
    return jsonify(res), (200 if res.get("success") else 400)


# --- 5. Machinery Rental ---
@app.get("/api/machinery")
def api_get_machinery():
    division = request.args.get("division", "")
    machine = request.args.get("machine", "")
    return jsonify(api.get_machinery(division=division, machine=machine))


@app.post("/api/machinery")
def api_add_machinery():
    d = request.get_json(silent=True) or {}
    return jsonify(
        api.add_machinery_rental(
            d.get("machine", ""), d.get("days", 1), d.get("renter", ""),
            d.get("contact", ""), d.get("location", ""),
            provider=d.get("provider", ""),
        )
    )


# --- 6. Seeds & Equipment Directory ---
@app.post("/api/seeds/search")
def api_search_seeds():
    d = request.get_json(silent=True) or {}
    return jsonify(api.get_seeds_directory(d.get("query", ""), d.get("search_by", "all")))


@app.post("/api/seeds/ai-recommend")
def api_seeds_ai_recommend():
    d = request.get_json(silent=True) or {}
    res = api.get_seed_ai_recommendation(
        season=d.get("season", "রবি"),
        soil=d.get("soil", "দোআঁশ"),
        division=d.get("division", "ঢাকা"),
        goal=d.get("goal", "সর্বোচ্চ মুনাফা"),
    )
    return jsonify(res), (200 if res.get("success") else 400)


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
        api.check_loan(
            d.get("age", 0),
            d.get("land_area", 0),
            d.get("experience", 0),
            d.get("previous_loans", 0),
            interest_rate=d.get("interest_rate", 4.0),
            tenure_months=d.get("tenure_months", 12),
        )
    )


# --- 8. Crop Rotation ---
@app.get("/api/rotations")
def api_get_rotations():
    return jsonify(api.get_rotations())


@app.post("/api/rotations")
def api_add_rotation():
    d = request.get_json(silent=True) or {}
    return jsonify(api.add_rotation_plan(d.get("field_name", ""), d.get("plan_name", ""), d.get("start_year", 2026)))


@app.delete("/api/rotations/<int:pid>")
def api_delete_rotation(pid):
    return jsonify(api.delete_rotation_plan(pid))


@app.post("/api/rotations/ai-advice")
def api_rotation_ai_advice():
    d = request.get_json(silent=True) or {}
    res = api.ask_rotation_ai_advice(
        field_name=d.get("field_name", ""),
        soil=d.get("soil", "দোআঁশ"),
        division=d.get("division", "ঢাকা"),
    )
    return jsonify(res), (200 if res.get("success") else 400)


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


@app.get("/api/ai-engines/status")
def api_ai_engines_status():
    return jsonify(api.get_ai_engines_status())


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
