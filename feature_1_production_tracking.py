"""
🌾 কৃষি উৎপাদন ট্র্যাকিং সিস্টেম
Crop Production Tracking Module
---------------------------------
ফসলের উৎপাদন, বীজ, সার, ফলন সবকিছু ট্র্যাক করুন
"""

import tkinter as tk
from tkinter import messagebox, ttk
import json
import os
from datetime import datetime
from pathlib import Path

# ডাটা ফাইলের নাম
PROD_DATA_FILE = str(Path(__file__).resolve().parent / "production_data.json")

class ProductionTracker:
    def __init__(self):
        self.data = self.load_data()
    
    def load_data(self):
        """ডাটা লোড করুন"""
        if os.path.exists(PROD_DATA_FILE):
            with open(PROD_DATA_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        return []
    
    def save_data(self):
        """ডাটা সেভ করুন"""
        with open(PROD_DATA_FILE, 'w', encoding='utf-8') as f:
            json.dump(self.data, f, ensure_ascii=False, indent=4)
    
    def add_production_record(self, crop_name, field_area, seed_amount, 
                             fertilizer_used, water_used, harvest_date, yield_kg, notes="",
                             season="বোরো", year=None):
        """নতুন উৎপাদন রেকর্ড যোগ করুন"""
        area_val = max(0.0, float(field_area))
        yield_val = max(0.0, float(yield_kg))
        next_id = max((int(r.get("id", 0)) for r in self.data), default=0) + 1
        rec_year = int(year) if year else datetime.now().year
        yield_per_acre = round(yield_val / (area_val / 100.0), 2) if area_val > 0 else 0.0
        yield_per_bigha = round(yield_val / (area_val / 33.0), 2) if area_val > 0 else 0.0
        record = {
            "id": next_id,
            "date": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "year": rec_year,
            "season": (season or "বোরো").strip(),
            "crop": crop_name,
            "field_area": area_val,  # শতক
            "seed_amount": seed_amount,  # কেজি
            "fertilizer_used": fertilizer_used,  # কেজি
            "water_used": water_used,  # ঘণ্টা
            "harvest_date": harvest_date or datetime.now().strftime("%Y-%m-%d"),
            "yield_kg": yield_val,
            "yield_maund": round(yield_val / 40.0, 2),
            "yield_per_acre": yield_per_acre,
            "yield_per_bigha": yield_per_bigha,
            "notes": notes
        }
        self.data.append(record)
        self.save_data()
        return record

    def delete_production_record(self, record_id):
        """নির্দিষ্ট রেকর্ড মুছে ফেলুন"""
        rid = int(record_id)
        self.data = [r for r in self.data if int(r.get("id", -1)) != rid]
        self.save_data()
        return self.data
    
    def get_crop_history(self, crop_name):
        """নির্দিষ্ট ফসলের ইতিহাস পান"""
        return [r for r in self.data if r['crop'].lower() == crop_name.lower()]
    
    def get_average_yield(self, crop_name):
        """গড় ফলন পান (প্রতি একরে ভারিত গড় কেজি)"""
        records = self.get_crop_history(crop_name)
        if not records:
            return 0
        total_area = sum(float(r.get('field_area', 0)) for r in records)
        total_yield = sum(float(r.get('yield_kg', 0)) for r in records)
        if total_area > 0:
            return round(total_yield / (total_area / 100.0), 2)
        return round(sum(float(r.get('yield_per_acre', 0)) for r in records) / len(records), 2)
    
    def get_summary_stats(self):
        """সামগ্রিক পরিসংখ্যান পান"""
        if not self.data:
            return {}
        
        crops = {}
        for record in self.data:
            crop = record['crop']
            if crop not in crops:
                crops[crop] = {
                    'count': 0,
                    'total_area': 0.0,
                    'total_yield': 0.0,
                    'total_maund': 0.0,
                    'avg_yield': 0.0,
                    'avg_yield_per_acre': 0.0,
                    'avg_yield_per_bigha': 0.0
                }
            area_val = float(record.get('field_area', 0))
            yield_val = float(record.get('yield_kg', 0))
            crops[crop]['count'] += 1
            crops[crop]['total_area'] = round(crops[crop]['total_area'] + area_val, 2)
            crops[crop]['total_yield'] = round(crops[crop]['total_yield'] + yield_val, 2)
            crops[crop]['total_maund'] = round(crops[crop]['total_yield'] / 40.0, 2)
            tot_area = crops[crop]['total_area']
            tot_yield = crops[crop]['total_yield']
            crops[crop]['avg_yield_per_acre'] = round(tot_yield / (tot_area / 100.0), 2) if tot_area > 0 else 0.0
            crops[crop]['avg_yield_per_bigha'] = round(tot_yield / (tot_area / 33.0), 2) if tot_area > 0 else 0.0
            crops[crop]['avg_yield'] = crops[crop]['avg_yield_per_acre']
        
        return crops


def open_production_tracker_window(root):
    """উৎপাদন ট্র্যাকিং উইন্ডো খুলুন"""
    tracker_win = tk.Toplevel(root)
    tracker_win.title("🌾 কৃষি উৎপাদন ট্র্যাকিং")
    tracker_win.geometry("700x600")
    tracker_win.config(bg="#e8f5e9")

    header = tk.Frame(tracker_win, bg="#388e3c")
    header.pack(fill="x")
    tk.Label(header, text="🌾 উৎপাদন ট্র্যাকিং", bg="#388e3c", fg="white",
             font=("Arial", 13, "bold"), pady=10).pack()
    
    tracker = ProductionTracker()
    
    # ======= ইনপুট ফ্রেম =======
    input_frame = tk.LabelFrame(tracker_win, text="📝 নতুন উৎপাদন রেকর্ড", 
                                bg="#e8f5e9", font=("Arial", 11, "bold"))
    input_frame.pack(fill="x", padx=10, pady=10)
    
    # ফসলের নাম
    tk.Label(input_frame, text="ফসলের নাম:", bg="#e8f5e9", font=("Arial", 10)).pack(side="left", padx=5, pady=5)
    crop_entry = tk.Entry(input_frame, width=15)
    crop_entry.pack(side="left", padx=5, pady=5)
    
    # জমির আয়তন
    tk.Label(input_frame, text="জমি (শতক):", bg="#e8f5e9", font=("Arial", 10)).pack(side="left", padx=5, pady=5)
    area_entry = tk.Entry(input_frame, width=10)
    area_entry.pack(side="left", padx=5, pady=5)
    
    # ফলন
    tk.Label(input_frame, text="ফলন (কেজি):", bg="#e8f5e9", font=("Arial", 10)).pack(side="left", padx=5, pady=5)
    yield_entry = tk.Entry(input_frame, width=10)
    yield_entry.pack(side="left", padx=5, pady=5)
    
    # ======= ফলাফল ফ্রেম =======
    result_frame = tk.LabelFrame(tracker_win, text="📊 উৎপাদন ইতিহাস", 
                                 bg="#e8f5e9", font=("Arial", 11, "bold"))
    result_frame.pack(fill="both", expand=True, padx=10, pady=10)
    
    # ট্রি ভিউ
    columns = ("ফসল", "জমি (শতক)", "ফলন (কেজি)", "প্রতি একর", "তারিখ")
    tree = ttk.Treeview(result_frame, columns=columns, height=15, show='headings')
    
    for col in columns:
        tree.heading(col, text=col)
        tree.column(col, width=130)
    
    tree.pack(fill="both", expand=True)
    
    # ======= বোতাম ফ্রেম =======
    button_frame = tk.Frame(tracker_win, bg="#e8f5e9")
    button_frame.pack(fill="x", padx=10, pady=10)
    
    def refresh_table():
        for item in tree.get_children():
            tree.delete(item)
        for record in tracker.data:
            tree.insert('', 'end', values=(
                record['crop'],
                f"{record['field_area']} শতক",
                f"{record['yield_kg']} কেজি",
                f"{record['yield_per_acre']:.2f} কেজি",
                record['date'].split()[0]
            ))
    
    def add_new_record():
        try:
            crop = crop_entry.get() or "অজানা"
            area = float(area_entry.get() or 0)
            yield_val = float(yield_entry.get() or 0)
            
            tracker.add_production_record(
                crop_name=crop,
                field_area=area,
                seed_amount=0,
                fertilizer_used=0,
                water_used=0,
                harvest_date=datetime.now().strftime("%Y-%m-%d"),
                yield_kg=yield_val,
                notes=""
            )
            messagebox.showinfo("সফল", f"✅ {crop} এর রেকর্ড যোগ হয়েছে!")
            crop_entry.delete(0, tk.END)
            area_entry.delete(0, tk.END)
            yield_entry.delete(0, tk.END)
            refresh_table()
        except ValueError:
            messagebox.showerror("ত্রুটি", "❌ সঠিক সংখ্যা দিন")
    
    tk.Button(button_frame, text="✅ রেকর্ড যোগ করুন", command=add_new_record,
              bg="#4caf50", fg="white", font=("Arial", 10, "bold"), padx=15, pady=8,
              relief="flat", bd=0, activebackground="#66bb6a").pack(side="left", padx=5)
    
    tk.Button(button_frame, text="🔄 রিফ্রেশ", command=refresh_table,
              bg="#2196f3", fg="white", font=("Arial", 10, "bold"), padx=15, pady=8,
              relief="flat", bd=0, activebackground="#42a5f5").pack(side="left", padx=5)
    
    tk.Button(button_frame, text="❌ বন্ধ করুন", command=tracker_win.destroy,
              bg="#f44336", fg="white", font=("Arial", 10, "bold"), padx=15, pady=8,
              relief="flat", bd=0, activebackground="#e57373").pack(side="left", padx=5)
    
    refresh_table()


if __name__ == "__main__":
    root = tk.Tk()
    root.title("Production Tracker Test")
    root.geometry("400x200")
    tk.Button(root, text="Open Tracker", command=lambda: open_production_tracker_window(root)).pack(pady=20)
    root.mainloop()
