#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Unified Backend API for all 10 Smart Farming Features.
Reuses the exact classes, data files, and formulas from feature_1..feature_10
and farming.db without altering existing logic.
"""

import base64
import os
import sqlite3
import sys
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=False)
RICE_AI_DIR = BASE_DIR / "rice-disease-ai"
if str(RICE_AI_DIR) not in sys.path:
    sys.path.insert(0, str(RICE_AI_DIR))

from feature_1_production_tracking import ProductionTracker
from feature_2_farmer_profile import FarmerProfile
from feature_3_land_mapping import LandMapping
from feature_4_fertilizer_calculator import FERTILIZER_REQUIREMENTS
from feature_5_machinery_rental import MachineryRental
from feature_6_seeds_equipment import SeedsEquipmentDirectory
from feature_7_loan_checker import LoanEligibilityChecker
from feature_8_crop_rotation import CropRotationPlanner
from feature_9_video_library import VideoLibrary
from feature_10_report_export import ReportExporter

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "farming.db"


class FeaturesBackend:
    """Exposes all 10 feature modules and DB queries cleanly for WebView, Bottle & Flask."""

    def _ensure_reminders_table(self):
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        cur.execute("""
            CREATE TABLE IF NOT EXISTS reminders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                remind_date TEXT,
                remind_time TEXT,
                status TEXT DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()
        conn.close()

    def get_reminders(self):
        self._ensure_reminders_table()
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        cur.execute(
            "SELECT id, title, remind_date, remind_time, status, created_at "
            "FROM reminders ORDER BY id DESC LIMIT 30"
        )
        rows = cur.fetchall()
        conn.close()
        return {
            "reminders": [
                {
                    "id": r[0],
                    "title": r[1],
                    "remind_date": r[2] or "",
                    "remind_time": r[3] or "",
                    "status": r[4] or "pending",
                    "created_at": r[5] or "",
                }
                for r in rows
            ]
        }

    def add_reminder(self, title, remind_date="", remind_time="08:00"):
        self._ensure_reminders_table()
        clean_title = (title or "").strip() or "কৃষি কাজের অনুস্মারক"
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO reminders (title, remind_date, remind_time, status) VALUES (?, ?, ?, 'pending')",
            (clean_title, remind_date or "", remind_time or "08:00"),
        )
        rid = cur.lastrowid
        conn.commit()
        conn.close()
        res = self.get_reminders()
        res["added_id"] = rid
        return res

    def delete_reminder(self, reminder_id):
        self._ensure_reminders_table()
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        cur.execute("DELETE FROM reminders WHERE id = ?", (int(reminder_id),))
        conn.commit()
        conn.close()
        return self.get_reminders()

    def get_districts(self, division=""):
        if not DB_PATH.exists():
            return {"districts": []}
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        if division:
            cur.execute(
                "SELECT DISTINCT district FROM crops WHERE division LIKE ? ORDER BY district",
                (f"%{division}%",),
            )
        else:
            cur.execute("SELECT DISTINCT district FROM crops ORDER BY district")
        rows = [r[0] for r in cur.fetchall() if r[0]]
        conn.close()
        return {"districts": rows}

    # --- 1. Production Tracking & Year-over-Year Comparison ---
    def get_production_comparison(self, records=None):
        tracker_data = records if records is not None else ProductionTracker().data
        grouped = {}
        for r in tracker_data:
            crop = (r.get("crop") or "ফসল").strip()
            yr = r.get("year")
            if not yr:
                dstr = str(r.get("date") or "")
                try:
                    yr = int(dstr[:4]) if dstr[:4].isdigit() else 2026
                except Exception:
                    yr = 2026
            area = max(0.01, float(r.get("field_area", 0) or 0))
            yk = float(r.get("yield_kg", 0) or 0)
            grouped.setdefault(crop, {}).setdefault(int(yr), {"area": 0.0, "yield": 0.0})
            grouped[crop][int(yr)]["area"] += area
            grouped[crop][int(yr)]["yield"] += yk

        comparisons = []
        for crop, yr_map in grouped.items():
            years = sorted(yr_map.keys())
            if len(years) >= 2:
                prev_y, curr_y = years[-2], years[-1]
                prev_pa = round(yr_map[prev_y]["yield"] / (yr_map[prev_y]["area"] / 100.0), 1)
                curr_pa = round(yr_map[curr_y]["yield"] / (yr_map[curr_y]["area"] / 100.0), 1)
                prev_pb = round(yr_map[prev_y]["yield"] / (yr_map[prev_y]["area"] / 33.0), 1)
                curr_pb = round(yr_map[curr_y]["yield"] / (yr_map[curr_y]["area"] / 33.0), 1)
                pct = round(((curr_pa - prev_pa) / prev_pa) * 100.0, 1) if prev_pa > 0 else 0.0
                trend = "উন্নতি" if pct > 1.0 else ("অবনতি" if pct < -1.0 else "স্থিতিশীল")
            else:
                curr_y = years[-1]
                prev_y = curr_y - 1
                curr_pa = round(yr_map[curr_y]["yield"] / (yr_map[curr_y]["area"] / 100.0), 1)
                curr_pb = round(yr_map[curr_y]["yield"] / (yr_map[curr_y]["area"] / 33.0), 1)
                prev_pa = 0.0
                prev_pb = 0.0
                pct = 0.0
                trend = "নতুন রেকর্ড"
            comparisons.append({
                "crop": crop,
                "prev_year": prev_y,
                "curr_year": curr_y,
                "prev_yield_per_acre": prev_pa,
                "curr_yield_per_acre": curr_pa,
                "prev_yield_per_bigha": prev_pb,
                "curr_yield_per_bigha": curr_pb,
                "change_pct": pct,
                "trend": trend,
            })
        return comparisons

    def get_production(self):
        tracker = ProductionTracker()
        return {
            "records": tracker.data,
            "stats": tracker.get_summary_stats(),
            "comparison": self.get_production_comparison(tracker.data),
        }

    def add_production(self, crop, field_area, yield_kg, notes="", season="বোরো", year=None):
        tracker = ProductionTracker()
        rec = tracker.add_production_record(
            crop_name=crop,
            field_area=float(field_area),
            seed_amount=0,
            fertilizer_used=0,
            water_used=0,
            harvest_date="",
            yield_kg=float(yield_kg),
            notes=notes,
            season=season or "বোরো",
            year=year,
        )
        return {
            "record": rec,
            "records": tracker.data,
            "stats": tracker.get_summary_stats(),
            "comparison": self.get_production_comparison(tracker.data),
        }

    def delete_production(self, record_id):
        tracker = ProductionTracker()
        tracker.delete_production_record(record_id)
        return {
            "records": tracker.data,
            "stats": tracker.get_summary_stats(),
            "comparison": self.get_production_comparison(tracker.data),
        }

    # --- 2. Farmer Profile & Nearby Farmer Voice/Text Community Chat ---
    def _ensure_community_table(self):
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        cur.execute("""
            CREATE TABLE IF NOT EXISTS community_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sender_name TEXT NOT NULL,
                district TEXT DEFAULT 'বাংলাদেশ',
                topic TEXT DEFAULT 'সাধারণ পরামর্শ',
                message_text TEXT DEFAULT '',
                audio_b64 TEXT DEFAULT '',
                audio_mime TEXT DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        cnt = cur.execute("SELECT COUNT(*) FROM community_messages").fetchone()[0]
        if cnt == 0:
            seeds = [
                ("রহিম উদ্দিন", "বগুড়া", "আলু ও নাবি ধসা", "ভাই, আমার বগুড়ার ৩৩ শতক আলু ক্ষেতে সকালের কুয়াশায় পাতায় কালো দাগ পড়ছে — কারও জানা সমাধান আছে?"),
                ("সালমা বেগম", "দিনাজপুর", "আলু ও নাবি ধসা", "রহিম ভাই, কুয়াশা বেশি থাকলে রিডোমিল গোল্ড (২ গ্রাম/লিটার) বিকেলে স্প্রে করলে দ্রুত থেমে যায়, আমি গতবার উপকার পেয়েছি।"),
                ("কামাল হোসেন", "কুমিল্লা", "বোরো ধান", "এবার ব্রি ধান-৯২ লাগিয়ে বিঘায় ২৩ মণ পেয়েছি! শুধু ইউরিয়া ৩ কিস্তিতে দেবেন আর কাইচ থোড়ের সময় পটাশ দেবেন।"),
                ("জব্বার মিয়া", "যশোর", "সবজি পোকা", "বেগুনের ডগা ছিদ্রকারী পোকা দমনে ফেরোমন ফাঁদ দিলে বিষ ছাড়াই ৭০% পোকা কমে যায়।"),
            ]
            cur.executemany(
                "INSERT INTO community_messages (sender_name, district, topic, message_text) VALUES (?, ?, ?, ?)",
                seeds,
            )
        conn.commit()
        conn.close()

    def get_community_messages(self, district=""):
        self._ensure_community_table()
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        if district and district != "সব":
            cur.execute(
                "SELECT id, sender_name, district, topic, message_text, audio_b64, audio_mime, created_at "
                "FROM community_messages WHERE district LIKE ? ORDER BY id DESC LIMIT 40",
                (f"%{district}%",),
            )
        else:
            cur.execute(
                "SELECT id, sender_name, district, topic, message_text, audio_b64, audio_mime, created_at "
                "FROM community_messages ORDER BY id DESC LIMIT 40"
            )
        rows = cur.fetchall()
        conn.close()
        messages = [
            {
                "id": r[0],
                "sender_name": r[1],
                "district": r[2] or "বাংলাদেশ",
                "topic": r[3] or "পরামর্শ",
                "message_text": r[4] or "",
                "audio_b64": r[5] or "",
                "audio_mime": r[6] or "",
                "created_at": r[7] or "",
            }
            for r in reversed(rows)
        ]
        return {"messages": messages}

    def add_community_message(self, sender_name, district="বাংলাদেশ", topic="মাঠের সমস্যা", message_text="", audio_b64="", audio_mime=""):
        self._ensure_community_table()
        clean_sender = (sender_name or "").strip() or "স্মার্ট কৃষক"
        clean_msg = (message_text or "").strip()
        if not clean_msg and not audio_b64:
            return {"success": False, "error": "বার্তা বা ভয়েস রেকর্ড দিন।"}
        if audio_b64 and len(audio_b64) > 1_200_000:
            return {"success": False, "error": "ভয়েস মেসেজটি খুব বড় (সর্বোচ্চ ১৫-২০ সেকেন্ড)।"}
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO community_messages (sender_name, district, topic, message_text, audio_b64, audio_mime) VALUES (?, ?, ?, ?, ?, ?)",
            (clean_sender, district or "বাংলাদেশ", topic or "মাঠের সমস্যা", clean_msg, audio_b64 or "", audio_mime or ""),
        )
        conn.commit()
        conn.close()
        res = self.get_community_messages()
        res["success"] = True
        return res

    def get_farmers(self):
        profile = FarmerProfile()
        farmers = profile.get_all_farmers()
        total_land = sum(f.get("land_area", 0) for f in farmers)
        chat = self.get_community_messages()
        return {
            "farmers": farmers,
            "total_farmers": len(farmers),
            "total_land": total_land,
            "messages": chat.get("messages", []),
        }

    def add_farmer(self, name, phone, division, district, land_area, experience=0):
        profile = FarmerProfile()
        farmer = profile.add_farmer(name, phone, division, district, float(land_area))
        if experience:
            profile.update_farmer(farmer["id"], experience_years=int(experience))
        farmers = profile.get_all_farmers()
        total_land = sum(f.get("land_area", 0) for f in farmers)
        return {"farmer": farmer, "farmers": farmers, "total_farmers": len(farmers), "total_land": total_land}

    # --- 3. Land Mapping ---
    def get_land_plots(self):
        mapper = LandMapping()
        return {"plots": mapper.data, "summary": mapper.get_land_summary()}

    def add_land_plot(self, name, area, location, soil_type, current_crop, elevation="মাঝারি জমি", irrigation_source="নলকূপ"):
        mapper = LandMapping()
        plot = mapper.add_land_plot(name, float(area), location, soil_type, current_crop, elevation=elevation, irrigation_source=irrigation_source)
        return {"plot": plot, "plots": mapper.data, "summary": mapper.get_land_summary()}

    def delete_land_plot(self, plot_id):
        mapper = LandMapping()
        mapper.delete_land_plot(plot_id)
        return {"plots": mapper.data, "summary": mapper.get_land_summary()}

    # --- 4. Fertilizer Calculator ---
    def get_fertilizer_crops(self):
        return {"crops": list(FERTILIZER_REQUIREMENTS.keys()) + ["ভুট্টা", "সরিষা", "পেঁয়াজ", "টমেটো"]}

    def calculate_fertilizer(self, crop, area_value, unit="decimal", soil_type=""):
        area_val = max(0.0, float(area_value))
        if unit == "decimal":
            area_hectare = area_val / 247.105
        elif unit == "bigha":
            area_hectare = (area_val * 33.0) / 247.105
        elif unit == "acre":
            area_hectare = (area_val * 100.0) / 247.105
        elif unit == "katha":
            area_hectare = (area_val * 1.65) / 247.105
        else:
            area_hectare = area_val

        extra_crops = {
            "ভুট্টা": {
                "ইউরিয়া": 250,
                "টিএসপি": 120,
                "এমওপি": 80,
                "জিপসাম": 60,
                "গোবর সার": 5000,
            },
            "সরিষা": {
                "ইউরিয়া": 180,
                "টিএসপি": 130,
                "এমওপি": 70,
                "জিপসাম": 100,
                "বোরন": 8,
                "গোবর সার": 4000,
            },
            "পেঁয়াজ": {
                "ইউরিয়া": 175,
                "টিএসপি": 140,
                "এমওপি": 130,
                "জিপসাম": 90,
                "গোবর সার": 8000,
            },
            "টমেটো": {
                "ইউরিয়া": 220,
                "টিএসপি": 160,
                "এমওপি": 150,
                "জিপসাম": 60,
                "গোবর সার": 10000,
            },
        }
        soil_factors = {
            "বেলে": 1.08,
            "বেলে দোআঁশ": 1.04,
            "দোআঁশ": 1.0,
            "এঁটেল": 0.98,
            "পলি": 0.95,
        }
        soil_mult = soil_factors.get((soil_type or "").strip(), 1.0)
        reqs = FERTILIZER_REQUIREMENTS.get(crop) or extra_crops.get(crop, FERTILIZER_REQUIREMENTS["ধান"])

        unit_prices = {
            "ইউরিয়া": 27,
            "টিএসপি": 27,
            "এমওপি": 20,
            "জিপসাম": 15,
            "জিংক সালফেট": 180,
            "সিংগল সুপার সালফেট": 18,
            "বোরন": 220,
            "গোবর সার": 3,
        }
        breakdown = {}
        cost_breakdown = {}
        total_cost = 0.0
        for k, v in reqs.items():
            kg = round(v * area_hectare * soil_mult, 2)
            breakdown[k] = kg
            item_cost = round(kg * unit_prices.get(k, 25), 0)
            cost_breakdown[k] = item_cost
            total_cost += item_cost

        urea_total = breakdown.get("ইউরিয়া", 0.0)
        basal_items = [
            f"{k}: {round(val * 0.5, 1) if k == 'এমওপি' and crop in ('আলু', 'টমেটো', 'ভুট্টা') else val} কেজি"
            for k, val in breakdown.items()
            if k != "ইউরিয়া"
        ]
        schedule = [
            {
                "stage": "১ম ধাপ — জমি তৈরির শেষ চাষে",
                "detail": f"ইউরিয়া {round(urea_total / 3.0, 1)} কেজি + " + ", ".join(basal_items[:4]),
            },
            {
                "stage": "২য় ধাপ — রোপণের ১৫-২০ দিন পর",
                "detail": f"ইউরিয়া {round(urea_total / 3.0, 1)} কেজি (কুশি বৃদ্ধির সময় হালকা পানিতে)",
            },
            {
                "stage": "৩য় ধাপ — রোপণের ৪০-৪৫ দিন পর",
                "detail": f"বাকি ইউরিয়া {round(urea_total / 3.0, 1)} কেজি (কাইচ থোড় আসার আগে)",
            },
        ]

        area_dec = round(area_hectare * 247.105, 2)
        return {
            "crop": crop,
            "soil_type": soil_type or "দোআঁশ (আদর্শ)",
            "soil_multiplier": soil_mult,
            "area_hectare": round(area_hectare, 4),
            "area_decimal": area_dec,
            "area_bigha": round(area_dec / 33.0, 2),
            "area_acre": round(area_dec / 100.0, 2),
            "breakdown": breakdown,
            "cost_breakdown": cost_breakdown,
            "total_cost_bdt": round(total_cost, 0),
            "application_schedule": schedule,
        }

    # --- 5. Machinery Rental & Local Area Providers ---
    AREA_MACHINERY_PROVIDERS = [
        {"id": 1, "provider": "সবুজ বাংলা কম্বাইন হারভেস্টার", "machine": "ধানকাটা মেশিন", "division": "ঢাকা", "district": "গাজীপুর", "area": "জয়দেবপুর", "daily_rate": 2000, "weekly_rate": 10000, "bigha_rate": 1400, "distance": "২.৩ কিমি", "rating": 4.9, "phone": "০১৭১১-৫৫০১২৩"},
        {"id": 2, "provider": "মায়ের দোয়া এগ্রো সার্ভিস", "machine": "ট্রাক্টর", "division": "রাজশাহী", "district": "বগুড়া", "area": "শেরপুর", "daily_rate": 1500, "weekly_rate": 8000, "bigha_rate": 550, "distance": "১.৮ কিমি", "rating": 4.8, "phone": "০১৮১২-৭৭৮৮১২"},
        {"id": 3, "provider": "পদ্মা পাওয়ার টিলার ও ট্রাক্টর", "machine": "ট্রাক্টর", "division": "ঢাকা", "district": "নারায়ণগঞ্জ", "area": "রূপগঞ্জ", "daily_rate": 1450, "weekly_rate": 7800, "bigha_rate": 500, "distance": "৪.১ কিমি", "rating": 4.7, "phone": "০১৯১১-৪৪৩৩২২"},
        {"id": 4, "provider": "বরেন্দ্র সৌর ও ডিজেল সেচ কেন্দ্র", "machine": "সেচপাম্প", "division": "রাজশাহী", "district": "নওগাঁ", "area": "মহাদেবপুর", "daily_rate": 400, "weekly_rate": 2000, "bigha_rate": 300, "distance": "১.২ কিমি", "rating": 4.8, "phone": "০১৭৩৩-৬৬৭৭৯৯"},
        {"id": 5, "provider": "তিস্তা আধুনিক বীজ বপন ও চাষ", "machine": "বীজ বপন মেশিন", "division": "রংপুর", "district": "দিনাজপুর", "area": "বিরল", "daily_rate": 800, "weekly_rate": 4000, "bigha_rate": 450, "distance": "৩.০ কিমি", "rating": 4.6, "phone": "০১৭৪৪-২২৯৯১১"},
        {"id": 6, "provider": "যশোর মাড়াই ও ফসল প্রক্রিয়াজাত", "machine": "ধান খোলার মেশিন", "division": "খুলনা", "district": "যশোর", "area": "ঝিকরগাছা", "daily_rate": 500, "weekly_rate": 2500, "bigha_rate": 250, "distance": "২.৫ কিমি", "rating": 4.7, "phone": "০১৬১১-৮৮৫৫৪৪"},
        {"id": 7, "provider": "মেঘনা কৃষি যন্ত্রপাতি সমবায়", "machine": "ধানকাটা মেশিন", "division": "চট্টগ্রাম", "district": "কুমিল্লা", "area": "চান্দিনা", "daily_rate": 1950, "weekly_rate": 9800, "bigha_rate": 1350, "distance": "৩.৪ কিমি", "rating": 4.8, "phone": "০১৮২২-৩৩৪৪৫৫"},
        {"id": 8, "provider": "হাওর এক্সপ্রেস হারভেস্টার", "machine": "ধানকাটা মেশিন", "division": "সিলেট", "district": "সুনামগঞ্জ", "area": "তাহিরপুর", "daily_rate": 2100, "weekly_rate": 10500, "bigha_rate": 1500, "distance": "২.৭ কিমি", "rating": 4.9, "phone": "০১৭৫৫-৯৯১১০০"},
        {"id": 9, "provider": "ব্রহ্মপুত্র ডিজেল ও সেচ ঘর", "machine": "ডিজেল ইঞ্জিন", "division": "ময়মনসিংহ", "district": "ময়মনসিংহ", "area": "ত্রিশাল", "daily_rate": 500, "weekly_rate": 2500, "bigha_rate": 320, "distance": "১.৯ কিমি", "rating": 4.6, "phone": "০১৭৬৬-১১২২৩৩"},
        {"id": 10, "provider": "দক্ষিণাঞ্চল কৃষি যন্ত্র কেন্দ্র", "machine": "ট্রাক্টর", "division": "বরিশাল", "district": "বরিশাল", "area": "বাবুগঞ্জ", "daily_rate": 1500, "weekly_rate": 8000, "bigha_rate": 550, "distance": "২.৪ কিমি", "rating": 4.7, "phone": "০১৭৭৭-৪৪৫৫৮৮"},
    ]

    def get_machinery(self, division="", machine=""):
        mr = MachineryRental()
        providers = list(self.AREA_MACHINERY_PROVIDERS)
        div = (division or "").strip()
        mach = (machine or "").strip()
        if mach and mach != "সব":
            providers = [p for p in providers if p["machine"] == mach]
        if div and div != "সব":
            local = [p for p in providers if div in p["division"] or div in p["district"]]
            other = [p for p in providers if p not in local]
            providers = local + other
        return {"machines": mr.machines, "providers": providers, "rentals": mr.rentals}

    def add_machinery_rental(self, machine, days, renter, contact, location, provider=""):
        mr = MachineryRental()
        rec = mr.add_rental(machine, int(days), renter, contact, location, provider=provider)
        return {"rental": rec, "providers": self.AREA_MACHINERY_PROVIDERS, "rentals": mr.rentals}

    # --- 6. Seeds & Equipment Directory + New High-Yield Varieties ---
    SEED_VARIETIES_CATALOG = [
        {"name": "ব্রি ধান-১০২ (নতুন জাত)", "crop": "ধান", "is_new": True, "season": "রবি (বোরো)", "duration": "১৫০ দিন", "yield_bigha": "২৪–২৬ মণ/বিঘা", "profit_bigha": 26500, "soil": "দোআঁশ/পলি", "highlight": "জিংক সমৃদ্ধ ও অতি উচ্চফলনশীল নতুন বোরো জাত (৮.৫–৯.৬ টন/হেক্টর)।"},
        {"name": "বঙ্গবন্ধু ধান-১০০ (নতুন জাত)", "crop": "ধান", "is_new": True, "season": "রবি (বোরো)", "duration": "১৪৮ দিন", "yield_bigha": "২৩–২৫ মণ/বিঘা", "profit_bigha": 25000, "soil": "দোআঁশ/এঁটেল", "highlight": "চিকন ও সুস্বাদু চাল, বাজারদর বেশি এবং ব্লাস্ট রোগ প্রতিরোধী।"},
        {"name": "ব্রি ধান-৯২", "crop": "ধান", "is_new": False, "season": "রবি (বোরো)", "duration": "১৬০ দিন", "yield_bigha": "২৪–২৭ মণ/বিঘা", "profit_bigha": 24800, "soil": "দোআঁশ", "highlight": "বোরো মৌসুমে সর্বোচ্চ ফলনশীল জনপ্রিয় জাত।"},
        {"name": "বিনা ধান-১৭ (নতুন জাত)", "crop": "ধান", "is_new": True, "season": "খরিপ-২ (আমন)", "duration": "১১৮ দিন", "yield_bigha": "১৯–২১ মণ/বিঘা", "profit_bigha": 20500, "soil": "মাঝারি/উঁচু জমি", "highlight": "স্বল্পমেয়াদি ও ৩০% কম ইউরিয়া লাগে — আমনের পর দ্রুত আলু/সরিষা করা যায়!"},
        {"name": "বারি হাইব্রিড ভুট্টা-১৬ (নতুন জাত)", "crop": "ভুট্টা", "is_new": True, "season": "রবি ও খরিপ-১", "duration": "১৩০ দিন", "yield_bigha": "৩২–৩৫ মণ/বিঘা", "profit_bigha": 29500, "soil": "বেলে দোআঁশ/পলি", "highlight": "সর্বোচ্চ মুনাফার হাইব্রিড জাত; পোল্ট্রি ও গো-খাদ্যে সারা বছর চাহিদা।"},
        {"name": "বারি আলু-৯০ (স্যানশাইন - নতুন)", "crop": "আলু", "is_new": True, "season": "রবি (শীত)", "duration": "৮৫ দিন", "yield_bigha": "৮৫–৯৫ মণ/বিঘা", "profit_bigha": 42000, "soil": "বেলে দোআঁশ", "highlight": "নাবি ধসা রোগ সহনশীল ও দ্রুত পাকে — শীতকালীন সর্বোচ্চ লাভজনক ফসল।"},
        {"name": "বারি গম-৩৩ (নতুন জাত)", "crop": "গম", "is_new": True, "season": "রবি (শীত)", "duration": "১১৩ দিন", "yield_bigha": "১৫–১৭ মণ/বিঘা", "profit_bigha": 19000, "soil": "দোআঁশ/বেলে দোআঁশ", "highlight": "গমের ব্লাস্ট রোগ প্রতিরোধী এবং জিংক সমৃদ্ধ।"},
        {"name": "বারি সরিষা-১৮ (নতুন জাত)", "crop": "সরিষা", "is_new": True, "season": "রবি (শীত)", "duration": "৯০ দিন", "yield_bigha": "৭–৮ মণ/বিঘা", "profit_bigha": 18500, "soil": "দোআঁশ/পলি", "highlight": "উচ্চ তেলযুক্ত ক্যানোলা মানের সরিষা, কম খরচে নিশ্চিত লাভ।"},
        {"name": "বারি টমেটো-১৯ (নতুন গ্রীষ্ম/শীত)", "crop": "সবজি", "is_new": True, "season": "সারা বছর / রবি", "duration": "৭৫ দিন", "yield_bigha": "১২০–১৪০ মণ/বিঘা", "profit_bigha": 55000, "soil": "উঁচু দোআঁশ", "highlight": "ভাইরাস প্রতিরোধী — উচ্চবাজার দরের কারণে বিঘাপ্রতি সর্বোচ্চ আয়।"},
    ]

    def get_seeds_directory(self, query="", search_by="all"):
        sd = SeedsEquipmentDirectory()
        q = (query or "").strip()
        if not q:
            results = sd.data
            varieties = sorted(self.SEED_VARIETIES_CATALOG, key=lambda x: x["profit_bigha"], reverse=True)
        elif search_by == "location":
            results = [s for s in sd.data if q.lower() in s.get("division", "").lower() or q.lower() in s.get("district", "").lower()]
            varieties = sorted(self.SEED_VARIETIES_CATALOG, key=lambda x: x["profit_bigha"], reverse=True)
        else:
            ql = q.lower()
            results = [
                s for s in sd.data
                if ql in s.get("name", "").lower()
                or ql in s.get("division", "").lower()
                or ql in s.get("district", "").lower()
                or any(ql in p.lower() for p in s.get("products", []))
            ]
            varieties = [
                v for v in self.SEED_VARIETIES_CATALOG
                if ql in v["name"].lower() or ql in v["crop"].lower() or ql in v["season"].lower() or ql in v["highlight"].lower()
            ] or sorted(self.SEED_VARIETIES_CATALOG, key=lambda x: x["profit_bigha"], reverse=True)
        return {"stores": results, "varieties": varieties}

    def add_seed_store(self, name, store_type, products, division, district, location, phone):
        sd = SeedsEquipmentDirectory()
        prod_list = [p.strip() for p in products.split(",") if p.strip()] if isinstance(products, str) else products
        store = sd.add_store(name, store_type, prod_list, division, district, location, phone, rating=4.5)
        return {"store": store, "stores": sd.data}

    # --- 7. Loan Eligibility Checker ---
    def check_loan(self, age, land_area, experience, previous_loans=0, interest_rate=4.0, tenure_months=12):
        checker = LoanEligibilityChecker()
        return checker.check_eligibility(
            int(age), float(land_area), int(experience), float(previous_loans or 0),
            interest_rate=float(interest_rate or 4.0), tenure_months=int(tenure_months or 12)
        )

    # --- 8. Crop Rotation Planner ---
    def get_rotations(self):
        planner = CropRotationPlanner()
        return {"templates": planner.rotations, "benefits": planner.rotation_benefits, "plans": planner.data}

    def add_rotation_plan(self, field_name, plan_name, start_year):
        planner = CropRotationPlanner()
        crops = planner.get_rotation(plan_name) or [plan_name]
        plan = planner.add_plan(field_name, crops, int(start_year))
        return {
            "plan": plan,
            "selected_plan": plan_name,
            "templates": planner.rotations,
            "benefits": planner.rotation_benefits,
            "plans": planner.data,
        }

    def delete_rotation_plan(self, plan_id):
        planner = CropRotationPlanner()
        planner.delete_plan(plan_id)
        return {
            "templates": planner.rotations,
            "benefits": planner.rotation_benefits,
            "plans": planner.data,
        }

    def ask_rotation_ai_advice(self, field_name="", soil="দোআঁশ", division="ঢাকা"):
        planner = CropRotationPlanner()
        sys_inst = (
            "তুমি বাংলাদেশের শস্য-বিন্যাস ও মাটির স্বাস্থ্য বিশেষজ্ঞ। "
            "বছরে ৩ ফসল (খরিপ-১, খরিপ-২, রবি) অনুযায়ী এমন ফসল রোটেশন চক্র দাও যাতে মাটির নাইট্রোজেন বাড়ে, পোকা/রোগ কমে ও বিঘাপ্রতি আয় বাড়ে।"
        )
        prompt = (
            f"অঞ্চল: {division} | মাটি: {soil} | জমি: {field_name or 'কৃষকের জমি'}\n"
            f"সংরক্ষিত পরিকল্পনা: {planner.data[-4:]}\n"
            "৩টি মৌসুমে সেরা ফসল রোটেশন চক্র ও কারণ সংক্ষেপে বাংলায় লিখুন।"
        )
        return self._ask_gemini_quick(sys_inst, prompt, max_tokens=420)

    # --- 9. Video Library ---
    def get_videos(self, category="সব"):
        lib = VideoLibrary()
        if category and category != "সব":
            vids = lib.search_by_category(category)
        else:
            vids = lib.videos
        return {"videos": vids, "categories": ["সব"] + lib.get_categories()}

    def add_video(self, title, category, duration, url, channel):
        lib = VideoLibrary()
        v = lib.add_video(title, category, duration, "বাংলা", url, channel, rating=4.5)
        return {"video": v, "videos": lib.videos, "categories": ["সব"] + lib.get_categories()}

    # --- 10. Report Export ---
    def generate_report(self, report_type, params=None):
        params = params or {}
        exporter = ReportExporter()
        if report_type == "production":
            tracker = ProductionTracker()
            text = exporter.export_production_data(tracker.data)
        elif report_type == "financial":
            cost = float(params.get("cost", 0))
            revenue = float(params.get("revenue", 0))
            text = exporter.export_financial_summary(cost, revenue, revenue - cost)
        else:
            text = exporter.export_farming_plan(
                params.get("division", "ঢাকা"),
                params.get("district", "ঢাকা"),
                params.get("soil", "দোআঁশ"),
                params.get("season", "রবি"),
                params.get("crop", "ধান"),
                params.get("plant_time", "নভেম্বর-ডিসেম্বর"),
                params.get("fertilizer", "ইউরিয়া, টিএসপি, এমওপি"),
                params.get("water", "নিয়মিত সেচ"),
            )
        return {"report": text}

    # --- SQLite DB Crop Query ---
    def query_db_crops(self, division="", district="", soil="", season=""):
        if not DB_PATH.exists():
            return []
        season_aliases = {
            "খরিপ-১": ["খরিপ-১", "আউশ", "সারা বছর"],
            "খরিপ-২": ["খরিপ-২", "আমন", "সারা বছর"],
            "রবি": ["রবি", "বোরো", "সারা বছর"],
        }
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()

        def run_query(div, dist, sl, seas):
            query = "SELECT division, district, soil, season, crop, plant_time, fertilizer, water FROM crops WHERE 1=1"
            args = []
            if div:
                query += " AND division LIKE ?"
                args.append(f"%{div}%")
            if dist:
                query += " AND district LIKE ?"
                args.append(f"%{dist}%")
            if sl:
                query += " AND soil LIKE ?"
                args.append(f"%{sl}%")
            if seas:
                aliases = season_aliases.get(seas, [seas])
                placeholders = " OR ".join(["season LIKE ?"] * len(aliases))
                query += f" AND ({placeholders})"
                args.extend([f"%{a}%" for a in aliases])
            query += " LIMIT 12"
            cur.execute(query, args)
            return cur.fetchall()

        rows = run_query(division, district, soil, season)
        if not rows and division:
            rows = run_query(division, "", soil, season)
        if not rows and division:
            rows = run_query(division, "", "", season)
        if not rows and division:
            rows = run_query(division, "", "", "")
        conn.close()
        return [
            {
                "division": r[0], "district": r[1], "soil": r[2], "season": r[3],
                "crop": r[4], "plant_time": r[5], "fertilizer": r[6], "water": r[7]
            }
            for r in rows
        ]

    def get_dashboard_summary(self):
        """Aggregate real metrics across SQLite farming.db and existing feature JSON files."""
        prod = self.get_production()
        farmers = self.get_farmers()
        land = self.get_land_plots()
        rems = self.get_reminders()

        db_crop_count = 0
        divisions_count = 0
        health_score = 94
        health_status = "উত্তম • রোগমুক্ত"
        if DB_PATH.exists():
            conn = sqlite3.connect(str(DB_PATH))
            cur = conn.cursor()
            db_crop_count = cur.execute("SELECT COUNT(*) FROM crops").fetchone()[0]
            divisions_count = cur.execute("SELECT COUNT(DISTINCT division) FROM crops").fetchone()[0]
            try:
                rows = cur.execute(
                    "SELECT status FROM disease_detections ORDER BY id DESC LIMIT 10"
                ).fetchall()
                if rows:
                    healthy_cnt = sum(1 for (st,) in rows if (st or "").lower() == "healthy")
                    ratio = healthy_cnt / len(rows)
                    health_score = max(55, min(98, round(62 + ratio * 34)))
                    if health_score >= 85:
                        health_status = "উত্তম • রোগমুক্ত"
                    elif health_score >= 70:
                        health_status = "সতর্ক • নিয়মিত পর্যবেক্ষণ"
                    else:
                        health_status = "ঝুঁকিপূর্ণ • AI চিকিৎসা নিন"
            except Exception:
                pass
            conn.close()

        prod_stats = prod.get("stats") or {}
        land_summary = land.get("summary") or {}
        farmer_list = farmers.get("farmers") or []
        top_farmer = farmer_list[0] if farmer_list else {"name": "স্মার্ট কৃষক", "district": "বাংলাদেশ"}

        total_land_decimal = land_summary.get("total_area", 0) or farmers.get("total_land", 0)
        total_yield_kg = sum(float(r.get("yield_kg", 0)) for r in prod.get("records", []))

        return {
            "farmer": {
                "name": top_farmer.get("name", "স্মার্ট কৃষক"),
                "district": top_farmer.get("district", "বাংলাদেশ"),
                "division": top_farmer.get("division", "ঢাকা"),
                "total_farmers": farmers.get("total_farmers", 0),
            },
            "land": {
                "total_area": round(float(total_land_decimal), 2),
                "total_bigha": round(float(total_land_decimal) / 33.0, 2),
                "total_acre": round(float(total_land_decimal) / 100.0, 2),
                "total_plots": land_summary.get("total_plots", len(land.get("plots", []))),
                "crops_covered": land_summary.get("crops", []),
            },
            "production": {
                "total_yield_kg": round(float(total_yield_kg), 2),
                "total_maund": round(float(total_yield_kg) / 40.0, 2),
                "total_records": len(prod.get("records", [])),
                "records": prod.get("records", []),
                "stats": prod_stats,
            },
            "crop_health": {
                "score": health_score,
                "status": health_status,
                "db_recommendations": db_crop_count,
                "divisions_covered": divisions_count,
            },
            "irrigation": {
                "soil_moisture": "৬৪%",
                "next_schedule": "সকাল ০৬:৩০ (হালকা সেচ)",
                "pump_status": "প্রস্তুত",
            },
            "reminders": rems.get("reminders", []),
        }

    # --- 11. Multi-Engine AI Plant Disease Detection (ONNX + Pl@ntNet + Roboflow + AI কৃষিবিদ) ---
    _ai_predictor = None
    _rf_meta_cache = None

    def _resolve_env_key(self, var_name):
        env_file = BASE_DIR / ".env"
        if env_file.exists():
            load_dotenv(env_file, override=True)
        return (os.environ.get(var_name) or os.environ.get(f"\ufeff{var_name}") or "").strip()

    def _get_ai_predictor(self):
        if FeaturesBackend._ai_predictor is None:
            from services.prediction import RiceDiseasePredictor
            FeaturesBackend._ai_predictor = RiceDiseasePredictor()
        return FeaturesBackend._ai_predictor

    def _get_roboflow_meta(self, force=False):
        import json as _json
        import urllib.request as _req
        key = self._resolve_env_key("ROBOFLOW_API_KEY")
        custom_model = self._resolve_env_key("ROBOFLOW_MODEL_ID")
        if not key:
            return {"configured": False}
        if FeaturesBackend._rf_meta_cache is not None and not force:
            return FeaturesBackend._rf_meta_cache
        meta = {"configured": True, "workspace": "", "project": "", "model_id": custom_model, "trained_versions": 0}
        try:
            with _req.urlopen(f"https://api.roboflow.com/?api_key={key}", timeout=3.5) as r:
                d = _json.loads(r.read().decode("utf-8"))
            ws = d.get("workspace") or ""
            meta["workspace"] = ws
            if ws:
                with _req.urlopen(f"https://api.roboflow.com/{ws}?api_key={key}", timeout=3.5) as r2:
                    d2 = _json.loads(r2.read().decode("utf-8"))
                projs = d2.get("workspace", {}).get("projects", [])
                if projs:
                    p0 = projs[0]
                    meta["project"] = p0.get("name") or p0.get("id") or ""
                    meta["project_id"] = p0.get("id") or ""
                    meta["trained_versions"] = int(p0.get("versions") or 0)
                    if not custom_model and meta["project_id"] and meta["trained_versions"] >= 1:
                        meta["model_id"] = f"{meta['project_id']}/{meta['trained_versions']}"
        except Exception:
            pass
        FeaturesBackend._rf_meta_cache = meta
        return meta

    def get_ai_engines_status(self):
        rf_meta = self._get_roboflow_meta()
        pred = None
        onnx_ready = False
        try:
            pred = self._get_ai_predictor()
            onnx_ready = bool(pred and pred.model_loaded)
        except Exception:
            pass
        return {
            "onnx": {"configured": onnx_ready, "label": "ONNX লোকাল মডেল"},
            "plantnet": {"configured": bool(self._resolve_env_key("PLANTNET_API_KEY")), "label": "Pl@ntNet উদ্ভিদ শনাক্ত"},
            "roboflow": {
                "configured": bool(rf_meta.get("configured")),
                "workspace": rf_meta.get("workspace", ""),
                "project": rf_meta.get("project", ""),
                "trained_versions": rf_meta.get("trained_versions", 0),
                "label": "Roboflow ভিশন",
            },
            "ai_advisor": {"configured": bool(self._resolve_env_key("GEMINI_API_KEY")), "label": "AI কৃষিবিদ"},
        }

    def _identify_plant_with_plantnet(self, file_bytes, filename="leaf.jpg", mime_type="image/jpeg"):
        import requests as _requests
        key = self._resolve_env_key("PLANTNET_API_KEY")
        if not key:
            return {"used": False}
        crop_map = {
            "oryza": "ধান", "rice": "ধান",
            "solanum tuberosum": "আলু", "potato": "আলু",
            "zea mays": "ভুট্টা", "maize": "ভুট্টা", "corn": "ভুট্টা",
            "triticum": "গম", "wheat": "গম",
            "solanum lycopersicum": "টমেটো", "tomato": "টমেটো",
            "solanum melongena": "বেগুন", "eggplant": "বেগুন",
            "capsicum": "মরিচ", "pepper": "মরিচ",
            "brassica": "সরিষা/বাঁধাকপি",
            "allium cepa": "পেঁয়াজ", "onion": "পেঁয়াজ",
            "corchorus": "পাট", "jute": "পাট",
            "mangifera": "আম", "mango": "আম",
        }
        try:
            resp = _requests.post(
                f"https://my-api.plantnet.org/v2/identify/all?api-key={key}",
                files=[("images", (filename or "leaf.jpg", file_bytes, mime_type or "image/jpeg"))],
                data={"organs": "leaf"},
                timeout=3.5,
            )
            if resp.status_code != 200:
                return {"used": True, "found": False, "status_code": resp.status_code}
            d = resp.json()
            results = d.get("results") or []
            organs = d.get("predictedOrgans") or []
            organ_name = (organs[0].get("organ") if organs else "leaf") or "leaf"
            if not results:
                return {"used": True, "found": False, "organ": organ_name}
            top = results[0]
            sp = top.get("species") or {}
            sci = sp.get("scientificNameWithoutAuthor") or ""
            common = (sp.get("commonNames") or [""])[0]
            score_pct = round(float(top.get("score") or 0) * 100, 1)
            low_all = f"{sci} {common}".lower()
            crop_bn = next((bn for k_en, bn in crop_map.items() if k_en in low_all), common or sci)
            return {
                "used": True,
                "found": True,
                "scientific_name": sci,
                "common_name": common or sci,
                "crop_bn": crop_bn,
                "confidence_pct": score_pct,
                "organ": organ_name,
            }
        except Exception as e:
            return {"used": True, "found": False, "error": str(e)[:120]}

    def _detect_with_roboflow(self, file_bytes):
        import requests as _requests
        key = self._resolve_env_key("ROBOFLOW_API_KEY")
        if not key:
            return {"used": False}
        meta = self._get_roboflow_meta()
        model_id = meta.get("model_id") or ""
        if not model_id:
            return {
                "used": True,
                "ready_for_inference": False,
                "workspace": meta.get("workspace", ""),
                "project": meta.get("project", ""),
                "trained_versions": int(meta.get("trained_versions") or 0),
                "note": "Roboflow ওয়ার্কস্পেস সংযুক্ত; মডেল ভার্সন-১ ট্রেইন করলে অটো-ডিটেকশন সক্রিয় হবে।",
            }
        try:
            b64 = base64.b64encode(file_bytes).decode("utf-8")
            resp = _requests.post(
                f"https://detect.roboflow.com/{model_id}",
                params={"api_key": key},
                data=b64,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
                timeout=3.8,
            )
            if resp.status_code != 200:
                return {"used": True, "ready_for_inference": False, "status_code": resp.status_code}
            preds = resp.json().get("predictions") or []
            top_pred = max(preds, key=lambda x: float(x.get("confidence", 0))) if preds else None
            return {
                "used": True,
                "ready_for_inference": True,
                "model_id": model_id,
                "predictions": [
                    {"class": p.get("class", ""), "confidence_pct": round(float(p.get("confidence", 0)) * 100, 1)}
                    for p in preds[:5]
                ],
                "top_class": top_pred.get("class") if top_pred else "",
                "top_confidence_pct": round(float(top_pred.get("confidence", 0)) * 100, 1) if top_pred else 0.0,
            }
        except Exception as e:
            return {"used": True, "ready_for_inference": False, "error": str(e)[:120]}

    def detect_rice_disease(self, file_bytes, filename="leaf.jpg", content_type="", farmer_name="স্মার্ট কৃষক"):
        from concurrent.futures import ThreadPoolExecutor
        from services.image_validation import validate_image_bytes
        from services.prediction import MODEL_VERSION
        from feature_11_disease_detection import init_disease_tables, save_detection

        init_disease_tables()
        is_valid, err_msg, bgr_img = validate_image_bytes(
            file_bytes, filename=filename or "", content_type=content_type or ""
        )
        if not is_valid or bgr_img is None:
            return {
                "success": False,
                "status": "invalid_image",
                "error": err_msg or "অনুগ্রহ করে একটি সঠিক ছবি আপলোড করুন।",
                "model_version": MODEL_VERSION,
            }

        predictor = self._get_ai_predictor()
        with ThreadPoolExecutor(max_workers=3) as pool:
            fut_onnx = pool.submit(predictor.predict, bgr_img)
            fut_pn = pool.submit(self._identify_plant_with_plantnet, file_bytes, filename or "leaf.jpg", content_type or "image/jpeg")
            fut_rf = pool.submit(self._detect_with_roboflow, file_bytes)
            result = fut_onnx.result()
            pn_res = fut_pn.result()
            rf_res = fut_rf.result()

        engines = []
        if result.get("model_version"):
            engines.append("ONNX")
        if pn_res.get("found"):
            engines.append("Pl@ntNet")
        if rf_res.get("used"):
            engines.append("Roboflow")

        # Smart multi-crop rescue: if ONNX is uncertain or non-rice, or Roboflow/Pl@ntNet identifies another crop,
        # automatically ask AI কৃষিবিদ (Gemini Vision) so farmers get accurate diagnosis for ANY crop leaf!
        needs_ai_vision = (
            not result.get("success")
            or result.get("status") in ("low_confidence", "non_rice_warning", "non_plant_rejected")
            or (pn_res.get("found") and "oryza" not in (pn_res.get("scientific_name") or "").lower())
        )
        ai_vision = None
        if needs_ai_vision and self._resolve_env_key("GEMINI_API_KEY"):
            crop_hint = pn_res.get("crop_bn") or ""
            note = f"Pl@ntNet প্রজাতি: {crop_hint} ({pn_res.get('scientific_name', '')})" if crop_hint else ""
            ai_res = self.analyze_leaf_with_gemini(file_bytes, mime_type=content_type or "image/jpeg", note=note)
            if ai_res.get("success"):
                ai_vision = ai_res.get("analysis") or ""
                engines.append("AI কৃষিবিদ")
                # If ONNX rejected a valid plant that Pl@ntNet / AI Vision confirmed, upgrade response smoothly
                if not result.get("success") and (pn_res.get("found") or ai_vision):
                    result = {
                        "success": True,
                        "class_key": "multi_crop_ai",
                        "disease": crop_hint or "Multi-Crop Plant Analysis",
                        "disease_bn": f"{crop_hint + ' — ' if crop_hint else ''}AI কৃষিবিদ রোগ বিশ্লেষণ",
                        "crop": crop_hint or "crop",
                        "confidence": round((pn_res.get("confidence_pct", 82.0)) / 100.0, 3),
                        "status": "prediction_available",
                        "warning": None,
                        "model_version": f"{MODEL_VERSION}+ai",
                        "advice": {"bn": ai_vision.splitlines()[0] if ai_vision else "নিচের AI কৃষিবিদ পরামর্শ দেখুন।"},
                    }

        result["plantnet"] = pn_res
        result["roboflow"] = rf_res
        result["ai_vision"] = ai_vision
        result["engines_used"] = engines

        if result.get("success"):
            try:
                save_detection(filename or "uploaded_leaf.jpg", result, farmer_name=farmer_name or "স্মার্ট কৃষক")
            except Exception:
                pass
        return result

    def get_disease_history(self):
        from feature_11_disease_detection import init_disease_tables
        init_disease_tables()
        conn = sqlite3.connect(str(DB_PATH))
        cur = conn.cursor()
        cur.execute(
            "SELECT id, farmer_name, image_path, disease_name, disease_bn, confidence, status, created_at "
            "FROM disease_detections ORDER BY id DESC LIMIT 12"
        )
        rows = cur.fetchall()
        conn.close()
        return {
            "history": [
                {
                    "id": r[0],
                    "farmer_name": r[1],
                    "image_path": r[2],
                    "disease_name": r[3],
                    "disease_bn": r[4] or r[3],
                    "confidence": round(float(r[5] or 0) * 100, 1),
                    "status": r[6],
                    "created_at": r[7],
                }
                for r in rows
            ]
        }

    # --- 12. Gemini AI Agricultural Advisor (google-genai + gemini-3.5-flash-lite via fast models API) ---
    GEMINI_MODEL = "gemini-3.5-flash-lite"
    _gemini_client = None
    _gemini_client_key = None

    def _resolve_gemini_key(self):
        return self._resolve_env_key("GEMINI_API_KEY")

    def _get_gemini_client(self, key):
        from google import genai
        if FeaturesBackend._gemini_client is None or FeaturesBackend._gemini_client_key != key:
            FeaturesBackend._gemini_client = genai.Client(api_key=key)
            FeaturesBackend._gemini_client_key = key
        return FeaturesBackend._gemini_client

    def get_gemini_status(self):
        key = self._resolve_gemini_key()
        return {
            "configured": bool(key),
            "model": self.GEMINI_MODEL,
        }

    def _build_gemini_prompt(self, question, context=None, history=None):
        ctx = context or {}
        ctx_parts = []
        if ctx.get("division"):
            ctx_parts.append(f"বিভাগ: {ctx['division']}")
        if ctx.get("district"):
            ctx_parts.append(f"জেলা: {ctx['district']}")
        if ctx.get("soil"):
            ctx_parts.append(f"মাটি: {ctx['soil']}")
        if ctx.get("season"):
            ctx_parts.append(f"মৌসুম: {ctx['season']}")
        ctx_str = " | ".join(ctx_parts) if ctx_parts else "বাংলাদেশ সাধারণ কৃষি অঞ্চল"
        sys_inst = (
            "তুমি বাংলাদেশের একজন অভিজ্ঞ কৃষিবিজ্ঞানী ও স্মার্ট ফার্মিং সহায়ক। "
            "সহজ, স্পষ্ট ও কৃষক-বান্ধব বাংলায় সংক্ষেপে (৩-৫টি বুলেট পয়েন্টে) সরাসরি উত্তর দাও। "
            "BARI/BRRI নিয়ম মেনে ফসল, সার (বিঘা/শতক), সেচ ও প্রতিকার বলো; জরুরি হেল্পলাইন ১৬১২৩।"
        )
        prompt = f"কৃষকের অবস্থান ও পরিবেশ: {ctx_str}\nপ্রশ্ন: {question.strip()}"
        from google.genai import types
        contents = []
        for turn in (history or [])[-4:]:
            role = "model" if turn.get("role") == "bot" else "user"
            txt = (turn.get("text") or "").strip()
            if txt:
                contents.append(types.Content(role=role, parts=[types.Part.from_text(text=txt)]))
        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=prompt)]))
        cfg = types.GenerateContentConfig(
            system_instruction=sys_inst,
            thinking_config=types.ThinkingConfig(thinking_level="minimal"),
            max_output_tokens=380,
        )
        return contents, cfg

    def ask_gemini_advisor(self, question, context=None, history=None, previous_interaction_id=None):
        key = self._resolve_gemini_key()
        if not key:
            return {
                "success": False,
                "needs_key": True,
                "error": "সার্ভারের .env ফাইলে GEMINI_API_KEY সেট করা নেই।",
            }
        q = (question or "").strip()
        if not q:
            return {"success": False, "error": "অনুগ্রহ করে আপনার কৃষি প্রশ্ন লিখুন।"}

        contents, cfg = self._build_gemini_prompt(q, context, history=history)
        try:
            client = self._get_gemini_client(key)
            resp = client.models.generate_content(
                model=self.GEMINI_MODEL,
                contents=contents,
                config=cfg,
            )
            return {
                "success": True,
                "answer": (getattr(resp, "text", None) or "").strip() or "উত্তর তৈরি করা যায়নি।",
                "model": self.GEMINI_MODEL,
            }
        except Exception as e:
            return {"success": False, "error": f"Gemini API ত্রুটি: {str(e)}"}

    def stream_gemini_advisor(self, question, context=None, history=None, previous_interaction_id=None):
        import json as _json
        key = self._resolve_gemini_key()
        if not key:
            yield _json.dumps({"error": "সার্ভারের .env ফাইলে GEMINI_API_KEY সেট করা নেই।", "needs_key": True}, ensure_ascii=False) + "\n"
            return
        q = (question or "").strip()
        if not q:
            yield _json.dumps({"error": "অনুগ্রহ করে আপনার কৃষি প্রশ্ন লিখুন।"}, ensure_ascii=False) + "\n"
            return

        contents, cfg = self._build_gemini_prompt(q, context, history=history)
        try:
            client = self._get_gemini_client(key)
            for chunk in client.models.generate_content_stream(
                model=self.GEMINI_MODEL,
                contents=contents,
                config=cfg,
            ):
                txt = getattr(chunk, "text", None) or ""
                if txt:
                    yield _json.dumps({"delta": txt}, ensure_ascii=False) + "\n"
            yield _json.dumps({"done": True, "model": self.GEMINI_MODEL}, ensure_ascii=False) + "\n"
        except Exception as e:
            yield _json.dumps({"error": f"Gemini API ত্রুটি: {str(e)}"}, ensure_ascii=False) + "\n"

    def analyze_leaf_with_gemini(self, file_bytes, mime_type="image/jpeg", note=""):
        key = self._resolve_gemini_key()
        if not key:
            return {
                "success": False,
                "needs_key": True,
                "error": "সার্ভারের .env ফাইলে GEMINI_API_KEY সেট করা নেই।",
            }
        try:
            from google.genai import types
            client = self._get_gemini_client(key)
            prompt = (
                "এই ফসল বা পাতার ছবিটি পরীক্ষা করে বাংলায় সংক্ষেপে লেখো:\n"
                "১) ফসল ও সম্ভাব্য রোগ বা পোকামাকড়ের নাম\n"
                "২) মূল লক্ষণ\n"
                "৩) কার্যকর প্রতিকার ও জৈব/রাসায়নিক ব্যবস্থাপনা\n"
                + (f"কৃষকের নোট: {note}" if note else "")
            )
            resp = client.models.generate_content(
                model=self.GEMINI_MODEL,
                contents=[
                    types.Part.from_bytes(data=file_bytes, mime_type=mime_type or "image/jpeg"),
                    prompt,
                ],
                config=types.GenerateContentConfig(
                    system_instruction="তুমি বাংলাদেশের কৃষি রোগ-বালাই বিশেষজ্ঞ। বাংলায় সংক্ষেপে স্পষ্ট পরামর্শ দাও।",
                    thinking_config=types.ThinkingConfig(thinking_level="minimal"),
                    max_output_tokens=350,
                ),
            )
            return {
                "success": True,
                "analysis": (getattr(resp, "text", None) or "").strip(),
                "model": self.GEMINI_MODEL,
            }
        except Exception as e:
            return {"success": False, "error": f"Gemini ভিশন ত্রুটি: {str(e)}"}

    # --- 13. Shared Fast Gemini Data-Analysis Helpers across Smart Modules ---
    def _ask_gemini_quick(self, sys_inst, prompt, max_tokens=450):
        key = self._resolve_gemini_key()
        if not key:
            return {
                "success": False,
                "needs_key": True,
                "error": "সার্ভারের .env ফাইলে GEMINI_API_KEY সেট করা নেই।",
            }
        try:
            from google.genai import types
            client = self._get_gemini_client(key)
            resp = client.models.generate_content(
                model=self.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=sys_inst,
                    thinking_config=types.ThinkingConfig(thinking_level="minimal"),
                    max_output_tokens=max_tokens,
                ),
            )
            return {
                "success": True,
                "analysis": (getattr(resp, "text", None) or "").strip() or "পরামর্শ তৈরি করা যায়নি।",
                "model": self.GEMINI_MODEL,
            }
        except Exception as e:
            return {"success": False, "error": f"Gemini AI ত্রুটি: {str(e)}"}

    def analyze_production_with_gemini(self, division="বাংলাদেশ"):
        prod = self.get_production()
        recs = prod.get("records", [])[-12:]
        comp = prod.get("comparison", [])
        sys_inst = (
            "তুমি বাংলাদেশের একজন শীর্ষ কৃষি অর্থনীতিবিদ ও ডেটা বিশ্লেষক। "
            "কৃষকের গত বছর বনাম চলতি বছরের ফসলের ডেটা দেখে স্পষ্ট বাংলায় বলো: "
            "১) কোথায় উন্নতি বা অবনতি হয়েছে ও কেন, ২) আগামী মৌসুমে ফলন ও লাভ বাড়াতে ৩টি বাস্তব পদক্ষেপ ও সেরা জাত।"
        )
        prompt = (
            f"অঞ্চল: {division}\n"
            f"উৎপাদন রেকর্ডসমূহ (শতক ও কেজি): {recs}\n"
            f"বছর-ভিত্তিক তুলনা: {comp}\n"
            "উপরের ডেটা বিশ্লেষণ করে ৪-৬টি সংক্ষিপ্ত ও স্পষ্ট বুলেট পয়েন্টে পরামর্শ দাও।"
        )
        res = self._ask_gemini_quick(sys_inst, prompt, max_tokens=460)
        res["comparison"] = comp
        return res

    def ask_community_ai_reply(self, question, district="বাংলাদেশ"):
        q = (question or "").strip()
        if not q:
            return {"success": False, "error": "সমস্যা লিখুন।"}
        sys_inst = (
            "তুমি বাংলাদেশ কৃষক কমিউনিটির অভিজ্ঞ কৃষি বিশেষজ্ঞ। "
            "মাঠের সমস্যার তাৎক্ষণিক, সহজ ও নিরাপদ সমাধান ৩-৪টি পয়েন্টে বাংলায় লেখো (প্রয়োজনে হেল্পলাইন ১৬১২৩)।"
        )
        prompt = f"জেলা: {district}\nকৃষকের সমস্যা: {q}"
        return self._ask_gemini_quick(sys_inst, prompt, max_tokens=360)

    def ask_land_ai_planner(self, question="", division="ঢাকা", district=""):
        land = self.get_land_plots()
        plots = land.get("plots", [])
        summary = land.get("summary", {})
        sys_inst = (
            "তুমি বাংলাদেশের জমি-ব্যবস্থাপনা ও ফসল-পরিকল্পনা AI বিশেষজ্ঞ। "
            "কৃষকের প্রতিটি জমির আকার (শতক/বিঘা), মাটি ও উচ্চতা (উঁচু/মাঝারি/নিচু) অনুযায়ী "
            "কোন জমিতে কোন সময়ে কী চাষ করলে সর্বাধিক ফলন ও লাভ হবে তা স্পষ্ট বাংলায় সাজিয়ে দাও।"
        )
        user_q = (question or "").strip() or "আমার সব জমির প্লট ও মাটি অনুযায়ী কোন জমিতে এখন ও আগামী মৌসুমে কী চাষ করলে সবচেয়ে লাভ হবে?"
        prompt = (
            f"অবস্থান: {division} {district}\n"
            f"মোট জমি: {summary.get('total_area', 0)} শতক ({summary.get('total_bigha', 0)} বিঘা)\n"
            f"প্লটের বিস্তারিত তালিকা: {plots}\n"
            f"কৃষকের প্রশ্ন: {user_q}"
        )
        return self._ask_gemini_quick(sys_inst, prompt, max_tokens=480)

    def get_fertilizer_ai_prescription(self, crop, area_val, unit="bigha", soil_type="দোআঁশ", crop_stage="রোপণ/প্রাথমিক", symptoms=""):
        calc = self.calculate_fertilizer(crop, area_val, unit=unit, soil_type=soil_type)
        sys_inst = (
            "তুমি বাংলাদেশের অভিজ্ঞ উদ্ভিদ পুষ্টি ও বালাইনাশক বিশেষজ্ঞ (BARC/DAE নির্দেশিকা)। "
            "কৃষকের নির্দিষ্ট ফসল, জমির মাপ (বিঘা/শতক), বয়স ও লক্ষণ অনুযায়ী স্পষ্ট বাংলায় দাও:\n"
            "১) সুষম সার প্রয়োগের কিস্তি ও সঠিক পদ্ধতি\n"
            "২) সম্ভাব্য বা দৃশ্যমান পোকা/রোগের জন্য অনুমোদিত বালাইনাশক/ছত্রাকনাশকের জেনেরিক নাম ও প্রতি লিটার/বিঘায় ডোজ\n"
            "৩) স্প্রে করার সঠিক সময় ও জৈব বিকল্প।"
        )
        prompt = (
            f"ফসল: {crop} | জমি: {calc['area_bigha']} বিঘা ({calc['area_decimal']} শতক) | মাটি: {soil_type}\n"
            f"ফসলের বর্তমান ধাপ/বয়স: {crop_stage}\n"
            f"হিসাবকৃত সার (কেজি): {calc['breakdown']} | মোট আনুমানিক খরচ: ৳{calc['total_cost_bdt']}\n"
            f"মাঠের লক্ষণ/পোকার বিবরণ: {symptoms or 'কোনো বিশেষ রোগ নেই — নিয়মিত প্রতিরোধমূলক ব্যবস্থা চাই'}"
        )
        res = self._ask_gemini_quick(sys_inst, prompt, max_tokens=500)
        res["calculation"] = calc
        return res

    def get_seed_ai_recommendation(self, season="রবি", soil="দোআঁশ", division="ঢাকা", goal="সর্বোচ্চ মুনাফা"):
        sys_inst = (
            "তুমি বাংলাদেশ কৃষি গবেষণা ইনস্টিটিউট (BARI/BRRI/BINA) ও বীজ বাজার বিশ্লেষক। "
            "বর্তমান মৌসুম, মাটি ও অঞ্চল অনুযায়ী ৩টি সেরা ও নতুন উচ্চফলনশীল জাত তুলনা করে বলো আজ কোনটি চাষ করলে কৃষকের সবচেয়ে বেশি লাভ হবে (জীবনকাল, ফলন/বিঘা ও আনুমানিক লাভসহ)।"
        )
        prompt = (
            f"বিভাগ: {division} | মৌসুম: {season} | মাটি: {soil} | লক্ষ্য: {goal}\n"
            f"উপলব্ধ নতুন জাতসমূহ: {self.SEED_VARIETIES_CATALOG[:7]}"
        )
        return self._ask_gemini_quick(sys_inst, prompt, max_tokens=460)
