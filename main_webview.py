#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
স্মার্ট কৃষি পরিকল্পনা - Modern Web Dashboard
WebView-based application serving the modern agriculture dashboard
"""

import os
import sys
import subprocess
import time
import urllib.request
import webview
from pathlib import Path
import json
from features_api import FeaturesBackend

BASE_DIR = Path(__file__).resolve().parent
WEB_DIR = BASE_DIR / "web"
INDEX_FILE = WEB_DIR / "index.html"
STYLES_FILE = WEB_DIR / "styles.css"
SCRIPT_FILE = WEB_DIR / "script.js"

# Verify files exist
for file in [INDEX_FILE, STYLES_FILE, SCRIPT_FILE]:
    if not file.exists():
        print(f"⚠️ Warning: {file.name} not found in {BASE_DIR}")

DIVISION_COORDS = {
    "ঢাকা": (23.8103, 90.4125),
    "চট্টগ্রাম": (22.3569, 91.7832),
    "রাজশাহী": (24.3745, 88.6042),
    "খুলনা": (22.8456, 89.5403),
    "সিলেট": (24.8949, 91.8687),
    "রংপুর": (25.7439, 89.2752),
    "বরিশাল": (22.7010, 90.3535),
    "ময়মনসিংহ": (24.7471, 90.4203),
}

DIVISION_OFFICES = {
    "ঢাকা": [
        {"name": "ঢাকা জেলা কৃষি সম্প্রসারণ অফিস (খামারবাড়ি)", "distance": "২.৫ কিমি", "phone": "০২-৫৫০০১২৩"},
        {"name": "নারায়ণগঞ্জ উপজেলা কৃষি অফিস", "distance": "১৬ কিমি", "phone": "০২-৭৭১০০৫০"},
        {"name": "গাজীপুর জেলা কৃষি অফিস (জয়দেবপুর)", "distance": "২৮ কিমি", "phone": "০২-৯২৩০০৫২"},
    ],
    "চট্টগ্রাম": [
        {"name": "চট্টগ্রাম জেলা কৃষি সম্প্রসারণ অফিস (আগ্রাবাদ)", "distance": "৩.০ কিমি", "phone": "০৩১-৭২১৪৫০"},
        {"name": "কুমিল্লা আঞ্চলিক কৃষি গবেষণা কেন্দ্র", "distance": "৯৫ কিমি", "phone": "০৮১-৬৮৯১০"},
        {"name": "পটিয়া উপজেলা কৃষি অফিস", "distance": "২০ কিমি", "phone": "০৩০৩৫-৫৬১২৩"},
    ],
    "রাজশাহী": [
        {"name": "রাজশাহী জেলা কৃষি সম্প্রসারণ অফিস", "distance": "২.১ কিমি", "phone": "০৭২১-৭৭২৩১০"},
        {"name": "বগুড়া আঞ্চলিক উদ্যানতত্ত্ব কেন্দ্র (বারি)", "distance": "৭৮ কিমি", "phone": "০৫১-৬৫৭২০"},
        {"name": "নাটোর উপজেলা কৃষি অফিস", "distance": "৪০ কিমি", "phone": "০৭৭১-৬২৪৫০"},
    ],
    "খুলনা": [
        {"name": "খুলনা জেলা কৃষি সম্প্রসারণ অফিস (দৌলতপুর)", "distance": "২.৮ কিমি", "phone": "০৪১-৭৬২৩১০"},
        {"name": "যশোর আঞ্চলিক কৃষি গবেষণা কেন্দ্র", "distance": "৫৫ কিমি", "phone": "০৪২১-৬৮৩২০"},
        {"name": "সাতক্ষীরা উপজেলা কৃষি অফিস", "distance": "৬০ কিমি", "phone": "০৪৭১-৬৩২২০"},
    ],
    "সিলেট": [
        {"name": "সিলেট জেলা কৃষি সম্প্রসারণ অফিস (আম্বরখানা)", "distance": "২.২ কিমি", "phone": "০৮২১-৭১৬৫৪০"},
        {"name": "হবিগঞ্জ আঞ্চলিক ধান গবেষণা কেন্দ্র", "distance": "৬৮ কিমি", "phone": "০৮৩১-৫২৩৪০"},
        {"name": "সুনামগঞ্জ উপজেলা কৃষি অফিস", "distance": "৬২ কিমি", "phone": "০৮৭১-৬১৫২০"},
    ],
    "রংপুর": [
        {"name": "রংপুর আঞ্চলিক কৃষি সম্প্রসারণ অফিস", "distance": "২.০ কিমি", "phone": "০৫২১-৬২৩৫০"},
        {"name": "দিনাজপুর গম ও ভুট্টা গবেষণা ইনস্টিটিউট", "distance": "৬৫ কিমি", "phone": "০৫৩১-৬৩৩৪০"},
        {"name": "গাইবান্ধা উপজেলা কৃষি অফিস", "distance": "৫২ কিমি", "phone": "০৫৪১-৬১৪৫০"},
    ],
    "বরিশাল": [
        {"name": "বরিশাল আঞ্চলিক কৃষি গবেষণা কেন্দ্র (রহমতপুর)", "distance": "৪.৫ কিমি", "phone": "০৪৩১-৬২৪৫০"},
        {"name": "পটুয়াখালী জেলা কৃষি অফিস", "distance": "৪২ কিমি", "phone": "০৪৪১-৬২৩১০"},
        {"name": "ভোলা উপজেলা কৃষি অফিস", "distance": "৫৮ কিমি", "phone": "০৪৯১-৬১২৪০"},
    ],
    "ময়মনসিংহ": [
        {"name": "ময়মনসিংহ জেলা কৃষি সম্প্রসারণ অফিস ও বিনা", "distance": "৩.২ কিমি", "phone": "০৯১-৬৫৪৩০"},
        {"name": "বাংলাদেশ কৃষি বিশ্ববিদ্যালয় (বাকৃবি) সম্প্রসারণ কেন্দ্র", "distance": "৪.৮ কিমি", "phone": "০৯১-৬৭৪০০"},
        {"name": "জামালপুর আঞ্চলিক কৃষি গবেষণা কেন্দ্র", "distance": "৫৪ কিমি", "phone": "০৯৮১-৬৩৫২০"},
    ],
}

class CropAssistantAPI(FeaturesBackend):
    """API backend for crop assistant functionality"""
    _weather_cache = {}
    
    def __init__(self):
        self.crop_data = self._load_crop_data()
    
    def _load_crop_data(self):
        """Load crop data from JSON files"""
        crop_data = {}
        json_files = ['crop_data.json', 'rice_data.json', 'wheat_data.json', 'vegetable_data.json', 'potato_data.json']
        
        for filename in json_files:
            filepath = BASE_DIR / filename
            if filepath.exists():
                try:
                    with open(filepath, 'r', encoding='utf-8') as f:
                        crop_data[filename] = json.load(f)
                except Exception as e:
                    print(f"Error loading {filename}: {e}")
        
        return crop_data
    
    def get_suggestions(self, division, district, soil, season):
        """Get crop suggestions from farming.db or fallback data"""
        db_rows = self.query_db_crops(division, district, soil, season)
        if db_rows:
            crops = [
                {
                    'name': r['crop'],
                    'details': f"{r['division']} / {r['district']} • রোপণ: {r['plant_time']}",
                    'yield': r['season'],
                }
                for r in db_rows[:5]
            ]
            first = db_rows[0]
            return {
                'crops': crops,
                'fertilizer': first['fertilizer'] or 'ইউরিয়া, টিএসপি, এমওপি',
                'watering': first['water'] or 'নিয়মিত সেচ',
                'plantingTime': first['plant_time'] or 'মৌসুম অনুযায়ী',
            }
        return {
            'crops': [
                {'name': 'ধান', 'details': 'উৎপাদনশীল জাত - ব্রি ধান ২৮', 'yield': '৬.৫ টন/একর'},
                {'name': 'গম', 'details': 'শীতকালীন ফসল - আশ্রয়ী দাম', 'yield': '৪.৫ টন/একর'},
                {'name': 'ভুট্টা', 'details': 'উচ্চ ফলনশীল - ১২০ দিনে পরিপক্ক', 'yield': '৫.৮ টন/একর'}
            ],
            'fertilizer': 'ইউরিয়া ৩০০ কেজি/একর, ফসফেট ১৫০ কেজি/একর',
            'watering': 'গ্রীষ্মে ১৫ দিন পর পর, শীতে ২০ দিন পর পর',
            'expectedYield': '৬.৫ টন/একর',
            'plantingTime': 'জানুয়ারি-মার্চ',
            'harvestTime': 'জুন-আগস্ট'
        }
    
    def get_weather(self, division="ঢাকা"):
        """Get real-time weather from Open-Meteo for BD division with fast cache and offline fallback"""
        div = (division or "ঢাকা").strip() or "ঢাকা"
        lat, lon = DIVISION_COORDS.get(div, DIVISION_COORDS["ঢাকা"])
        now = time.time()
        cached = CropAssistantAPI._weather_cache.get(div)
        if cached and (now - cached["ts"] < 600):
            return cached["data"]

        data = None
        try:
            url = (
                f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
                "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,surface_pressure,precipitation"
                "&daily=precipitation_probability_max&timezone=Asia%2FDhaka&forecast_days=3"
            )
            req = urllib.request.Request(url, headers={"User-Agent": "SmartFarmingBD/2.0"})
            with urllib.request.urlopen(req, timeout=2.5) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
            cur = raw.get("current") or {}
            daily = raw.get("daily") or {}
            temp_c = round(float(cur.get("temperature_2m", 28)))
            hum_pct = round(float(cur.get("relative_humidity_2m", 65)))
            wind_kmh = round(float(cur.get("wind_speed_10m", 10)))
            press_hpa = round(float(cur.get("surface_pressure", 1012)))
            wcode = int(cur.get("weather_code", 1))
            rain_probs = daily.get("precipitation_probability_max") or [20]
            rain_prob = int(max(rain_probs[:2]) if rain_probs else 20)

            if wcode in (0, 1):
                cond, wmode = "পরিষ্কার রোদ", "sunny"
            elif wcode in (2, 3, 45, 48):
                cond, wmode = "আংশিক মেঘলা", "cloudy"
            elif wcode >= 51:
                cond, wmode = "বৃষ্টি ও আর্দ্র", "rainy"
            else:
                cond, wmode = "স্বাভাবিক", "sunny"
            if wind_kmh >= 20 and wmode != "rainy":
                wmode = "windy"

            spray_ok = (rain_prob < 50) and (wind_kmh <= 18) and (wmode != "rainy")
            spray_advice = (
                "✅ আজ সকাল/বিকেলে সার ও বালাইনাশক স্প্রে করা নিরাপদ"
                if spray_ok
                else "⚠️ বৃষ্টি বা দমকা বাতাসের সম্ভাবনা — আজ সার/কীটনাশক স্প্রে স্থগিত রাখুন"
            )
            irrig_advice = (
                "💧 হালকা সেচের প্রয়োজন হতে পারে (মাটির আর্দ্রতা পরীক্ষা করুন)"
                if (rain_prob < 40 and hum_pct < 72)
                else "🌧️ পর্যাপ্ত আর্দ্রতা বা বৃষ্টির সম্ভাবনা — অতিরিক্ত সেচ আপাতত বন্ধ রাখুন"
            )
            est_moisture = max(35, min(92, round(hum_pct * 0.78 + rain_prob * 0.18)))

            data = {
                "division": div,
                "source": "লাইভ Open-Meteo",
                "temp": f"{temp_c}°C",
                "temp_num": temp_c,
                "condition": cond,
                "weatherMode": wmode,
                "humidity": f"{hum_pct}%",
                "humidity_num": hum_pct,
                "windSpeed": f"{wind_kmh} কিমি/ঘন্টা",
                "wind_num": wind_kmh,
                "rainProb": f"{rain_prob}%",
                "rain_prob_num": rain_prob,
                "estSoilMoisture": f"{est_moisture}%",
                "forecast": f"আগামী ৪৮ ঘণ্টায় বৃষ্টির সম্ভাবনা {rain_prob}%",
                "uvIndex": "মধ্যম" if temp_c < 33 else "উচ্চ",
                "pressure": f"{press_hpa} মিলিবার",
                "sprayAdvice": spray_advice,
                "irrigationAdvice": irrig_advice,
            }
        except Exception:
            data = {
                "division": div,
                "source": "আঞ্চলিক গড় ডেটা",
                "temp": "২৮°C",
                "temp_num": 28,
                "condition": "আংশিক মেঘলা",
                "weatherMode": "sunny",
                "humidity": "৬৫%",
                "humidity_num": 65,
                "windSpeed": "১২ কিমি/ঘন্টা",
                "wind_num": 12,
                "rainProb": "২৫%",
                "rain_prob_num": 25,
                "estSoilMoisture": "৬৪%",
                "forecast": "পরবর্তী ২ দিন হালকা বৃষ্টির সম্ভাবনা",
                "uvIndex": "মধ্যম",
                "pressure": "১০১৩ মিলিবার",
                "sprayAdvice": "✅ বাতাস কম থাকায় সকাল/বিকেলে স্প্রে নিরাপদ",
                "irrigationAdvice": "💧 সকাল ০৬:৩০ মিনিটে হালকা সেচ উপযোগী",
            }
        CropAssistantAPI._weather_cache[div] = {"ts": now, "data": data}
        return data
    
    def get_market_prices(self):
        """Get current market prices"""
        return {
            'crops': [
                {'name': 'ধান (খোসা ছাড়া)', 'price': '১৮০০-২০০০ টাকা/মণ', 'numeric': 1900, 'unit': 'মণ'},
                {'name': 'গম', 'price': '২১০০-২৩০০ টাকা/মণ', 'numeric': 2200, 'unit': 'মণ'},
                {'name': 'ভুট্টা', 'price': '১৪৫০-১৬০০ টাকা/মণ', 'numeric': 1525, 'unit': 'মণ'},
                {'name': 'আলু', 'price': '৩০-৩৫ টাকা/কেজি', 'numeric': 32, 'unit': 'কেজি'},
                {'name': 'টমেটো (সবজি)', 'price': '৪৫-৫৫ টাকা/কেজি', 'numeric': 50, 'unit': 'কেজি'},
                {'name': 'বেগুন ও মরিচ', 'price': '৫০-৭০ টাকা/কেজি', 'numeric': 60, 'unit': 'কেজি'},
                {'name': 'পেঁয়াজ', 'price': '৬০-৭৫ টাকা/কেজি', 'numeric': 68, 'unit': 'কেজি'}
            ],
            'lastUpdated': 'হালনাগাদ বাজার তথ্য'
        }

    def get_full_dashboard_summary(self, division="ঢাকা"):
        """Complete real dashboard summary combining SQLite, features, live weather & market"""
        base = self.get_dashboard_summary()
        use_div = (division or base.get("farmer", {}).get("division") or "ঢাকা").strip() or "ঢাকা"
        w = self.get_weather(use_div)
        base['weather'] = w
        base['market'] = self.get_market_prices()
        base['fertilizer_crops'] = self.get_fertilizer_crops().get('crops', [])
        base['irrigation'] = {
            "soil_moisture": w.get("estSoilMoisture", "৬৪%"),
            "next_schedule": w.get("irrigationAdvice", "সকাল ০৬:৩০ (হালকা সেচ)"),
            "pump_status": "প্রস্তুত",
        }
        return base
    
    def get_nearby_offices(self, division="", district=""):
        """Get division/district-aware Bangladesh DAE agriculture offices + Helpline 16123"""
        div = (division or "").strip()
        offices = list(DIVISION_OFFICES.get(div, DIVISION_OFFICES["ঢাকা"]))
        offices.append({
            "name": "জাতীয় কৃষি কল সেন্টার (কৃষি তথ্য সার্ভিস)",
            "distance": "হেল্পলাইন",
            "phone": "১৬১২৩ (২৪ ঘণ্টা)",
        })
        return {"division": div or "ঢাকা", "offices": offices}
    
    def calculate_profit(self, income=0, cost=0, cost_items=None, yield_maund=0, price_per_maund=0, area_bigha=1):
        """Calculate detailed profit, ROI%, break-even price per maund, and per-bigha metrics"""
        inc = float(income or 0)
        cst = float(cost or 0)
        ym = float(yield_maund or 0)
        ppm = float(price_per_maund or 0)
        bigha = max(0.01, float(area_bigha or 1))

        if isinstance(cost_items, dict) and any(float(v or 0) > 0 for v in cost_items.values()):
            cst = sum(max(0.0, float(v or 0)) for v in cost_items.values())
        if ym > 0 and ppm > 0:
            inc = ym * ppm

        profit = inc - cst
        margin_pct = (profit / inc * 100.0) if inc > 0 else 0.0
        roi_pct = (profit / cst * 100.0) if cst > 0 else 0.0
        breakeven_maund = (cst / ym) if ym > 0 else 0.0

        return {
            'income': f'{inc:,.0f} টাকা',
            'cost': f'{cst:,.0f} টাকা',
            'profit': f'{profit:,.0f} টাকা',
            'profitMargin': f'{margin_pct:.1f}%' if inc > 0 else '০%',
            'roiPercent': f'{roi_pct:.1f}%' if cst > 0 else '০%',
            'breakevenPrice': f'{breakeven_maund:,.0f} টাকা/মণ' if ym > 0 else '-',
            'perBighaProfit': f'{(profit / bigha):,.0f} টাকা/বিঘা',
            'numeric': {
                'income': round(inc, 2),
                'cost': round(cst, 2),
                'profit': round(profit, 2),
                'margin_pct': round(margin_pct, 1),
                'roi_pct': round(roi_pct, 1),
                'breakeven_per_maund': round(breakeven_maund, 1),
                'per_bigha_profit': round(profit / bigha, 1),
            }
        }
    
    def get_disease_info(self, crop=None):
        """Get crop disease information"""
        return {
            'common_diseases': [
                {'name': 'পাতার দাগ রোগ', 'symptoms': 'পাতায় বাদামি দাগ', 'cure': 'ছত্রাকনাশক ২ সপ্তাহ পর পর প্রয়োগ করুন'},
                {'name': 'শীষ পচা রোগ', 'symptoms': 'শীষ পচে যায়', 'cure': 'সুস্থ বীজ ব্যবহার করুন এবং জল নিকাশ ভালো করুন'},
                {'name': 'গাছের গোড়া পচা', 'symptoms': 'গাছ হঠাৎ মুড়ে পড়ে', 'cure': 'আক্রান্ত জায়গায় বোরো এবং সিঙ্ক দ্বারা চিকিৎসা করুন'}
            ]
        }

    def search_crop(self, query):
        """Search crop data from loaded JSON files with rich formatted details"""
        q = (query or '').strip().lower()
        results = []
        seen = set()
        for fname, data in self.crop_data.items():
            if isinstance(data, list):
                count = 0
                for item in data:
                    if q in json.dumps(item, ensure_ascii=False).lower():
                        crop_name = item.get('crop', 'ফসল')
                        loc = f"{item.get('division', '')} - {item.get('district', '')}".strip(' -')
                        key = (crop_name, loc, item.get('season', ''))
                        if key in seen:
                            continue
                        seen.add(key)
                        details = (
                            f"মাটি: {item.get('soil', '-')} | মৌসুম: {item.get('season', '-')} | "
                            f"রোপণ: {item.get('plant_time', '-')} | সার: {item.get('fertilizer', '-')}"
                        )
                        results.append({'name': f"{crop_name} ({loc})", 'details': details})
                        count += 1
                        if count >= 6:
                            break
            elif isinstance(data, dict) and q:
                count = 0
                for k, v in data.items():
                    if q in str(k).lower() or q in json.dumps(v, ensure_ascii=False).lower():
                        results.append({'name': k, 'details': str(v)[:180]})
                        count += 1
                        if count >= 4:
                            break
        return {'query': query, 'results': results}

    def get_crop_guide(self, guide_key):
        """Return step-by-step farming guide for rice, wheat, vegetable, potato or new varieties"""
        file_map = {
            'rice': ('🌾 ধান চাষের পদ্ধতি', 'rice_data.json'),
            'wheat': ('🌾 গম চাষের পদ্ধতি', 'wheat_data.json'),
            'vegetable': ('🥬 সবজি চাষের পদ্ধতি', 'vegetable_data.json'),
            'potato': ('🥔 আলু চাষের পদ্ধতি', 'potato_data.json'),
        }
        if guide_key == 'corn':
            return {
                'title': '🌽 ভুট্টা চাষের পদ্ধতি',
                'steps': {
                    'ধাপ ১: জমি ও মাটি': 'জলবদ্ধতামুক্ত বেলে দোআঁশ ও পলি দোআঁশ মাটি ভুট্টা চাষের জন্য উত্তম। ৩-৪ বার চাষ ও মই দিয়ে জমি ঝুরঝুরে করুন।',
                    'ধাপ ২: উন্নত জাত ও বপন': 'বারি হাইব্রিড ভুট্টা-৯, ১২, ১৬ বা ১৭ জাত নির্বাচন করুন। সারি থেকে সারি ৬০ সেমি ও গাছ থেকে গাছ ২০ সেমি দূরত্বে বীজ বুনুন।',
                    'ধাপ ৩: সুষম সার প্রয়োগ': 'শেষ চাষে জৈব সার, ইউরিয়া (এক-তৃতীয়াংশ), টিএসপি, এমওপি, জিপসাম ও জিংক সালফেট মাটিতে মিশিয়ে দিন। বাকি ইউরিয়া ২ কিস্তিতে উপরি প্রয়োগ করুন।',
                    'ধাপ ৪: সেচ ও নিষ্কাশন': 'অঙ্কুরোদগম, হাঁটু-উঁচু অবস্থা, মোচা বের হওয়া ও দানা বাঁধার সময় হালকা সেচ দিন। গোড়ায় পানি জমতে দেবেন না।',
                    'ধাপ ৫: ফসল সংগ্রহ': 'মোচা পরিপক্ক হয়ে খোসা খড়ের রঙ ধারণ করলে ও দানার গোড়ায় কালো দাগ পড়লে সংগ্রহ করুন (ফলন: ৮-১০ টন/হেক্টর)।'
                }
            }
        if guide_key == 'varieties':
            return {
                'title': '🌾 ধানের নতুন ও উচ্চফলনশীল জাত',
                'steps': {
                    'ব্রি ধান-২৮ (বোরো)': 'জীবনকাল ১৪০ দিন, ফলন ৬.০-৬.৫ টন/হেক্টর, চিকন ও সুস্বাদু চাল।',
                    'ব্রি ধান-২৯ (বোরো)': 'জীবনকাল ১৬০ দিন, ফলন ৭.৫-৮.০ টন/হেক্টর, বোরো মৌসুমের অন্যতম সেরা জাত।',
                    'ব্রি ধান-৪৯ (আমন)': 'জীবনকাল ১৩৫ দিন, ফলন ৫.৫ টন/হেক্টর, মাঝারি চিকন ও জনপ্রিয় আমন জাত।',
                    'ব্রি ধান-৮৭ (আমন)': 'জীবনকাল ১২৭ দিন, ফলন ৬.৫ টন/হেক্টর, খরা সহনশীল ও দ্রুত পাকে।',
                    'ব্রি ধান-৯২ (বোরো)': 'জীবনকাল ১৬০ দিন, ফলন ৮.৪-৯.৩ টন/হেক্টর, অতি উচ্চফলনশীল জাত।'
                }
            }
        title, fname = file_map.get(guide_key, ('🌾 ধান চাষের পদ্ধতি', 'rice_data.json'))
        steps = self.crop_data.get(fname, {})
        return {'title': title, 'steps': steps}

    def open_feature(self, name):
        """Launch the corresponding Python feature module"""
        feature_map = {
            'উৎপাদন ট্র্যাকিং': 'feature_1_production_tracking.py',
            'কৃষক প্রোফাইল': 'feature_2_farmer_profile.py',
            'জমির ম্যাপিং': 'feature_3_land_mapping.py',
            'সার ক্যালকুলেটর': 'feature_4_fertilizer_calculator.py',
            'যন্ত্রপাতি ভাড়া': 'feature_5_machinery_rental.py',
            'বীজ ডিরেক্টরি': 'feature_6_seeds_equipment.py',
            'ঋণ চেকার': 'feature_7_loan_checker.py',
            'ফসল রোটেশন': 'feature_8_crop_rotation.py',
            'ভিডিও লাইব্রেরি': 'feature_9_video_library.py',
            'রিপোর্ট এক্সপোর্ট': 'feature_10_report_export.py',
            'রিপোর্ট': 'feature_10_report_export.py',
        }
        script_name = feature_map.get(name)
        if script_name:
            script_path = BASE_DIR / script_name
            if script_path.exists():
                subprocess.Popen([sys.executable, str(script_path)], cwd=str(BASE_DIR))
                return {'status': 'launched', 'message': f'{name} চালু করা হয়েছে!'}
        return {'status': 'info', 'message': f'{name} মডিউলটি লোড হয়েছে।'}

# Initialize API
api = CropAssistantAPI()

# Create window with exposed API
if __name__ == '__main__':
    print('=' * 70)
    print('🌾 স্মার্ট কৃষি পরিকল্পনা - Modern Web Dashboard')
    print('=' * 70)
    
    window = webview.create_window(
        title='স্মার্ট কৃষি পরিকল্পনা',
        url=str(INDEX_FILE),
        js_api=api,
        width=1380,
        height=900,
        resizable=True,
        min_size=(1000, 700),
        background_color='#F0FDF4'
    )
    
    print('✅ Dashboard loading...')
    print('📍 Opening modern agriculture dashboard')
    print('=' * 70)
    
    webview.start(debug=False)