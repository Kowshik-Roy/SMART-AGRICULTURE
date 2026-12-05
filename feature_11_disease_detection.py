"""
Feature 11: AI-Based Rice Plant Disease Detection
Integrates with the rice-disease-ai FastAPI service and SQLite (farming.db).
"""
import json
import os
import sqlite3
import tkinter as tk
from datetime import datetime
from tkinter import filedialog, messagebox, ttk
import requests
from PIL import Image, ImageTk

AI_API_URL = os.environ.get("RICE_AI_API_URL", "http://127.0.0.1:8000")
DB_PATH = "farming.db"


def init_disease_tables():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS disease_detections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            farmer_name TEXT DEFAULT 'Farmer',
            image_path TEXT NOT NULL,
            disease_name TEXT NOT NULL,
            disease_bn TEXT,
            confidence REAL,
            status TEXT,
            model_version TEXT,
            advice TEXT,
            created_at TEXT NOT NULL
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS disease_knowledge (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            class_key TEXT UNIQUE NOT NULL,
            name_en TEXT NOT NULL,
            name_bn TEXT NOT NULL,
            symptoms TEXT,
            prevention TEXT,
            advice TEXT
        )
    """)
    knowledge_rows = [
        ("rice_bacterial_leaf_blight", "Rice Bacterial Leaf Blight", "ধান — ব্যাকটেরিয়াল লিফ ব্লাইট",
         "পাতার কিনারা থেকে শুরু হয়ে হলুদ-সাদা লম্বাটে দাগ পড়ে এবং পাতা শুকিয়ে যায়।",
         "সুষম সার ব্যবহার করুন, অতিরিক্ত ইউরিয়া পরিহার করুন এবং জমির পানি নিষ্কাশন ঠিক রাখুন।",
         "BRRI/DAE পরামর্শ: রোগ দেখা দিলে জমি থেকে পানি সরিয়ে দিন এবং কৃষি কর্মকর্তার পরামর্শ নিন।"),
        ("rice_blast", "Rice Blast", "ধান — ব্লাস্ট রোগ",
         "পাতায় চোখের আকৃতির (স্পিন্ডল) ধূসর-সাদা দাগ যার কিনারা বাদামি।",
         "রোগ প্রতিরোধী জাত (যেমন ব্রি ধান২৮/২৯ এর বিকল্প) ও সুষম পটাশ সার ব্যবহার করুন।",
         "BRRI/DAE পরামর্শ: প্রাথমিক অবস্থায় পটাশ সার উপরি প্রয়োগ ও বিশেষজ্ঞের পরামর্শ নিন।"),
        ("rice_brown_spot", "Rice Brown Spot", "ধান — বাদামি দাগ",
         "পাতায় ছোট গোলাকার বা ডিম্বাকার বাদামি দাগ পড়ে।",
         "সুস্থ বীজ ব্যবহার করুন এবং জমিতে পটাশ ও জৈব সারের ঘাটতি পূরণ করুন।",
         "BRRI/DAE পরামর্শ: মাটির উর্বরতা বাড়ান এবং বীজ শোধন করে বপন করুন।"),
        ("rice_healthy", "Rice - Healthy", "ধান — সুস্থ পাতা",
         "পাতা সম্পূর্ণ সবুজ ও সুস্থ, কোনো রোগের দাগ নেই।",
         "নিয়মিত জমি পর্যবেক্ষণ করুন এবং সুষম সার ও সেচ ব্যবস্থাপনা বজায় রাখুন।",
         "আপনার ধান গাছ সুস্থ আছে। নিয়মিত পরিচর্যা চালিয়ে যান।"),
        ("rice_tungro", "Rice Tungro", "ধান — টুংরো রোগ",
         "পাতা হলুদ-কমলা রঙের হয়ে যায় এবং গাছ খাটো হয়ে থাকে।",
         "সবুজ পাতাফড়িং (বাহক পোকা) দমন করুন এবং আক্রান্ত গাছ তুলে ফেলুন।",
         "BRRI/DAE পরামর্শ: দ্রুত নিকটস্থ কৃষি অফিসে যোগাযোগ করুন।"),
    ]
    cur.executemany(
        """
        INSERT OR IGNORE INTO disease_knowledge (class_key, name_en, name_bn, symptoms, prevention, advice)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        knowledge_rows,
    )
    conn.commit()
    conn.close()


def save_detection(image_path: str, res: dict, farmer_name: str = "Farmer"):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    advice_str = json.dumps(res.get("advice", {}), ensure_ascii=False)
    cur.execute(
        """
        INSERT INTO disease_detections
        (farmer_name, image_path, disease_name, disease_bn, confidence, status, model_version, advice, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            farmer_name,
            image_path,
            res.get("disease", "Unknown"),
            res.get("disease_bn", ""),
            float(res.get("confidence", 0.0)),
            res.get("status", "unknown"),
            res.get("model_version", "1.0.0"),
            advice_str,
            datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        ),
    )
    conn.commit()
    conn.close()


def open_disease_detection_window(parent=None):
    init_disease_tables()
    win = tk.Toplevel(parent) if parent else tk.Tk()
    win.title("AI Rice Disease Detection | ধানের রোগ শনাক্তকরণ")
    win.geometry("980x720")
    win.configure(bg="#f4f8f4")

    state = {"image_path": None, "last_result": None, "photo": None}

    header = tk.Frame(win, bg="#1b5e20", pady=12)
    header.pack(fill=tk.X)
    tk.Label(
        header,
        text="🌾 AI Rice Plant Disease Detection | ধানের পাতার রোগ শনাক্তকরণ",
        font=("Segoe UI", 15, "bold"),
        fg="white",
        bg="#1b5e20",
    ).pack()

    main_frame = tk.Frame(win, bg="#f4f8f4", padx=15, pady=10)
    main_frame.pack(fill=tk.BOTH, expand=True)

    left = tk.Frame(main_frame, bg="white", bd=1, relief=tk.SOLID, padx=12, pady=12)
    left.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=(0, 8))

    preview_lbl = tk.Label(left, text="No image selected\nকোনো ছবি নির্বাচন করা হয়নি", bg="#e8f5e9", width=42, height=16)
    preview_lbl.pack(pady=10, fill=tk.BOTH, expand=True)

    result_text = tk.Text(left, height=11, wrap=tk.WORD, font=("Segoe UI", 10), bg="#fafafa")
    result_text.pack(fill=tk.X, pady=(8, 0))

    def select_image():
        path = filedialog.askopenfilename(
            title="Select Rice Leaf Image",
            filetypes=[("Image files", "*.jpg *.jpeg *.png *.webp *.bmp")],
        )
        if not path:
            return
        state["image_path"] = path
        img = Image.open(path)
        img.thumbnail((360, 280))
        state["photo"] = ImageTk.PhotoImage(img)
        preview_lbl.configure(image=state["photo"], text="")

    def analyze_image():
        if not state["image_path"]:
            messagebox.showwarning("No Image", "Please upload a rice leaf image first.")
            return
        result_text.delete("1.0", tk.END)
        result_text.insert(tk.END, "Analyzing image with AI service...\n")
        win.update_idletasks()
        try:
            with open(state["image_path"], "rb") as f:
                resp = requests.post(
                    f"{AI_API_URL}/predict",
                    files={"file": (os.path.basename(state["image_path"]), f, "image/jpeg")},
                    timeout=15,
                )
            data = resp.json()
            state["last_result"] = data
            result_text.delete("1.0", tk.END)
            if not data.get("success"):
                result_text.insert(tk.END, f"⚠️ {data.get('error', 'Prediction failed')}\nStatus: {data.get('status')}")
                return

            save_detection(state["image_path"], data)
            load_history()

            conf_pct = data.get("confidence", 0.0) * 100
            advice_bn = data.get("advice", {}).get("bn", "")
            advice_en = data.get("advice", {}).get("en", "")
            warning = data.get("warning") or ""
            out = (
                f"Disease (EN): {data.get('disease')}\n"
                f"রোগ (BN): {data.get('disease_bn')}\n"
                f"Confidence: {conf_pct:.1f}% (AI estimate, not a guaranteed diagnosis)\n"
                f"Model: {data.get('model_version')}\n"
            )
            if warning:
                out += f"⚠️ Warning: {warning}\n"
            out += f"\nবাংলা পরামর্শ:\n{advice_bn}\n\nExpert Note:\n{advice_en}\n"
            out += "\n📞 Agricultural Helpline (DAE): 16123 | BRRI: +880-2-49272005"
            result_text.insert(tk.END, out)
        except requests.exceptions.ConnectionError:
            result_text.delete("1.0", tk.END)
            result_text.insert(tk.END, "❌ AI Service unavailable. Start rice-disease-ai FastAPI server on port 8000.")
        except Exception as exc:
            result_text.delete("1.0", tk.END)
            result_text.insert(tk.END, f"❌ Error: {exc}")

    def export_report():
        if not state["last_result"] or not state["last_result"].get("success"):
            messagebox.showinfo("No Report", "Run a successful detection first.")
            return
        save_path = filedialog.asksaveasfilename(
            defaultextension=".txt",
            filetypes=[("Text Report", "*.txt")],
            initialfile=f"rice_disease_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt",
        )
        if save_path:
            with open(save_path, "w", encoding="utf-8") as f:
                f.write("=== AI Rice Plant Disease Detection Report ===\n")
                f.write(result_text.get("1.0", tk.END))
            messagebox.showinfo("Saved", f"Report saved to {save_path}")

    def capture_from_camera():
        try:
            import cv2
            cap = cv2.VideoCapture(0)
            if not cap.isOpened():
                messagebox.showerror("Camera Error", "No webcam/camera detected.")
                return
            ret, frame = cap.read()
            cap.release()
            if not ret:
                messagebox.showerror("Camera Error", "Failed to capture image from camera.")
                return
            os.makedirs("uploads", exist_ok=True)
            cap_path = os.path.join("uploads", f"capture_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg")
            cv2.imwrite(cap_path, frame)
            state["image_path"] = cap_path
            img = Image.open(cap_path)
            img.thumbnail((360, 280))
            state["photo"] = ImageTk.PhotoImage(img)
            preview_lbl.configure(image=state["photo"], text="")
        except Exception as exc:
            messagebox.showerror("Camera Error", f"Could not capture photo: {exc}")

    def open_disease_library():
        lib_win = tk.Toplevel(win)
        lib_win.title("Disease Library | ধানের রোগের তথ্য ভাণ্ডার")
        lib_win.geometry("760x520")
        txt = tk.Text(lib_win, wrap=tk.WORD, font=("Segoe UI", 10), padx=12, pady=12)
        txt.pack(fill=tk.BOTH, expand=True)
        conn = sqlite3.connect(DB_PATH)
        cur = conn.cursor()
        cur.execute("SELECT name_en, name_bn, symptoms, prevention, advice FROM disease_knowledge")
        for en, bn, sym, prev, adv in cur.fetchall():
            txt.insert(tk.END, f"🌾 {en} ({bn})\n• লক্ষণ: {sym}\n• প্রতিরোধ: {prev}\n• পরামর্শ: {adv}\n{'-'*60}\n\n")
        conn.close()
        txt.configure(state=tk.DISABLED)

    btn_row = tk.Frame(left, bg="white")
    btn_row.pack(fill=tk.X, pady=8)
    tk.Button(btn_row, text="📷 Upload Image", command=select_image, bg="#2e7d32", fg="white", font=("Segoe UI", 9, "bold"), padx=8, pady=6).pack(side=tk.LEFT, padx=3)
    tk.Button(btn_row, text="📸 Camera", command=capture_from_camera, bg="#00838f", fg="white", font=("Segoe UI", 9, "bold"), padx=8, pady=6).pack(side=tk.LEFT, padx=3)
    tk.Button(btn_row, text="🔍 Detect", command=analyze_image, bg="#1565c0", fg="white", font=("Segoe UI", 9, "bold"), padx=8, pady=6).pack(side=tk.LEFT, padx=3)
    tk.Button(btn_row, text="📄 Report", command=export_report, bg="#ef6c00", fg="white", font=("Segoe UI", 9, "bold"), padx=8, pady=6).pack(side=tk.LEFT, padx=3)
    tk.Button(btn_row, text="📚 Library", command=open_disease_library, bg="#6a1b9a", fg="white", font=("Segoe UI", 9, "bold"), padx=8, pady=6).pack(side=tk.LEFT, padx=3)

    right = tk.Frame(main_frame, bg="white", bd=1, relief=tk.SOLID, padx=10, pady=10)
    right.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True)
    tk.Label(right, text="Detection History | পূর্ববর্তী রিপোর্ট", font=("Segoe UI", 12, "bold"), bg="white").pack(anchor=tk.W, pady=(0, 6))

    cols = ("Date", "Disease", "Confidence", "Status")
    tree = ttk.Treeview(right, columns=cols, show="headings", height=22)
    for c in cols:
        tree.heading(c, text=c)
        tree.column(c, width=105)
    tree.pack(fill=tk.BOTH, expand=True)

    def load_history():
        for row in tree.get_children():
            tree.delete(row)
        conn = sqlite3.connect(DB_PATH)
        cur = conn.cursor()
        cur.execute("SELECT created_at, disease_name, confidence, status FROM disease_detections ORDER BY id DESC LIMIT 50")
        for r in cur.fetchall():
            tree.insert("", tk.END, values=(r[0], r[1], f"{r[2]*100:.1f}%", r[3]))
        conn.close()

    load_history()
    if not parent:
        win.mainloop()


if __name__ == "__main__":
    open_disease_detection_window()
