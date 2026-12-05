#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
স্মার্ট কৃষি পরিকল্পনা - Modern Web Dashboard
WebView-based application serving the modern agriculture dashboard
"""

import os
import sys
import subprocess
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

class CropAssistantAPI(FeaturesBackend):
    """API backend for crop assistant functionality"""
    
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
    
    def get_weather(self):
        """Get weather information"""
        return {
            'temp': '২৮°C',
            'condition': 'আংশিক মেঘলা',
            'humidity': '৬৫%',
            'windSpeed': '১২ কিমি/ঘন্টা',
            'forecast': 'পরবর্তী ২ দিন বৃষ্টির সম্ভাবনা',
            'uvIndex': 'মধ্যম',
            'pressure': '১০১৩ মিলিবার'
        }
    
    def get_market_prices(self):
        """Get current market prices"""
        return {
            'crops': [
                {'name': 'ধান (খোসা ছাড়া)', 'price': '১৮০০-২০০০ টাকা/মণ', 'numeric': 1900},
                {'name': 'গম', 'price': '২১০০-২৩০০ টাকা/মণ', 'numeric': 2200},
                {'name': 'ভুট্টা', 'price': '১৪৫০-১৬০০ টাকা/মণ', 'numeric': 1525},
                {'name': 'আলু', 'price': '৩০-৩৫ টাকা/কেজি', 'numeric': 32},
                {'name': 'টমেটো (সবজি)', 'price': '৪৫-৫৫ টাকা/কেজি', 'numeric': 50},
                {'name': 'বেগুন ও মরিচ', 'price': '৫০-৭০ টাকা/কেজি', 'numeric': 60},
                {'name': 'পেঁয়াজ', 'price': '৬০-৭৫ টাকা/কেজি', 'numeric': 68}
            ],
            'lastUpdated': '৩০ মিনিট আগে'
        }

    def get_full_dashboard_summary(self):
        """Complete real dashboard summary combining SQLite, features, weather & market"""
        base = self.get_dashboard_summary()
        base['weather'] = self.get_weather()
        base['market'] = self.get_market_prices()
        base['fertilizer_crops'] = self.get_fertilizer_crops().get('crops', [])
        return base
    
    def get_nearby_offices(self):
        """Get nearby agriculture offices"""
        return {
            'offices': [
                {'name': 'ঢাকা জেলা কৃষি সম্প্রসারণ অফিস', 'distance': '২.৫ কিমি', 'phone': '০২-৫৫০০১২৩'},
                {'name': 'নারায়ণগঞ্জ উপজেলা কৃষি অফিস', 'distance': '৫.২ কিমি', 'phone': '০২-৭৭১০০৫০'},
                {'name': 'গাজীপুর জেলা কৃষি অফিস', 'distance': '৮.৭ কিমি', 'phone': '০২-৯২৩০০৫২'}
            ]
        }
    
    def calculate_profit(self, income, cost):
        """Calculate profit from income and cost"""
        profit = income - cost
        return {
            'income': f'{income:,.0f} টাকা',
            'cost': f'{cost:,.0f} টাকা',
            'profit': f'{profit:,.0f} টাকা',
            'profitMargin': f'{(profit/income*100):.1f}%' if income > 0 else '০%'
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