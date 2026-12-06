# 🌾 স্মার্ট কৃষি পরিকল্পনা (Smart Farming Bangladesh)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2ea44f?style=for-the-badge&logo=github)](https://kowshik-roy.github.io/SMART-AGRICULTURE/)
[![Demo Video](https://img.shields.io/badge/Demo%20Video-YouTube-red?style=for-the-badge&logo=youtube)](https://youtu.be/FEv6L4Wkv1s)

**Team:** Shinigami (`AM26-0065`) • **Project:** Smart Farming (`v1`)

| Resource | Link |
| :--- | :--- |
| 📄 **Proposal Doc** | [Google Slides Proposal](https://docs.google.com/presentation/d/1u2iixcEKcbG9AuuXh762ORLEplK3b76R/edit?usp=sharing&ouid=113151578190102781518&rtpof=true&sd=true) |
| 🎥 **Demo Video** | [https://youtu.be/FEv6L4Wkv1s](https://youtu.be/FEv6L4Wkv1s) |
| 💻 **GitHub Repo** | [https://github.com/Kowshik-Roy/SMART-AGRICULTURE](https://github.com/Kowshik-Roy/SMART-AGRICULTURE) |
| 🌐 **Live Prototype (UI)** | [https://kowshik-roy.github.io/SMART-AGRICULTURE/](https://kowshik-roy.github.io/SMART-AGRICULTURE/) |

An AI-powered, interactive **Smart Agriculture Platform** tailored for Bangladeshi farmers—combining localized crop planning, multi-engine plant disease detection, real-time division weather & spray advisories, voice-enabled farmer community chat, and financial/yield analytics.

> 🌐 **Live Preview:** [https://kowshik-roy.github.io/SMART-AGRICULTURE/](https://kowshik-roy.github.io/SMART-AGRICULTURE/) *(Static frontend preview via GitHub Pages; run locally with `python app.py` for full AI & database features.)*

---

## ✨ Key Features

1. **🌱 উৎপাদন ট্র্যাকিং (Production Tracking & Year-over-Year Analytics)**
   - Tracks harvests in Bangladeshi units (**শতক, বিঘা, একর, কেজি, মণ**).
   - Interactive **Year-over-Year Comparison Chart** showing yield improvement/decline (%) and **AI কৃষিবিদ** yield optimization insights.
2. **👨‍🌾 কৃষক প্রোফাইল ও কমিউনিটি চ্যাট (Farmer Network — Voice & Text)**
   - SQLite-persisted community chat where farmers can send text, **Bangla voice-to-text**, and **recorded audio voice messages** to solve field problems together or request instant **AI কৃষিবিদ** guidance.
3. **🗺️ জমির ম্যাপিং ও AI প্ল্যানার (Multi-Plot Land Mapping)**
   - Manages multiple plots with soil type, elevation (`উঁচু/মাঝারি/নিচু`), and irrigation source, paired with **Voice + Text AI seasonal crop planning**.
4. **🧪 সার ও বালাইনাশক ক্যালকুলেটর (Smart Fertilizer & Pesticide Calculator)**
   - Exact unit conversions (`শতক / কাঠা / বিঘা / একর / হেক্টর`), soil-adjusted NPK quantities, government-subsidized cost breakdown (৳), 3-stage application schedule, and AI pesticide/fungicide dosage prescriptions.
5. **🚜 এলাকাভিত্তিক যন্ত্রপাতি ভাড়া (Area Machinery Providers & Booking)**
   - Compares local agricultural machinery providers by division/district with daily, per-bigha, and weekly discounted rates.
6. **🌾 বীজ ডিরেক্টরি ও নতুন জাত (Seed Directory & Profitability Ranking)**
   - Lists BADC/authorized seed dealers and high-yielding Bangladeshi varieties (BRRI Dhan-102, Bangabandhu Dhan-100, BINA Dhan-17, BARI Hybrid Maize-16, BARI Alu-90, etc.) with AI profit recommendations.
7. **🔬 মাল্টি-ইঞ্জিন AI রোগ শনাক্তকরণ (Multi-Engine Plant Disease Scanner)**
   - Combines **Local ONNX Deep Learning** + **Pl@ntNet Species Identification** + **Roboflow Object Detection** + **AI কৃষিবিদ Vision** for accurate multi-crop leaf diagnosis and Bengali treatment advice.
8. **📊 লাভ-ক্ষতি, ROI ও ব্রেক-ইভেন বিশ্লেষক + 💳 ৪%/৮% কৃষি ঋণ EMI চেকার + 🔄 ফসল রোটেশন + 📐 জমি-মণ কনভার্টার + 🗓️ ফসল পঞ্জিকা ও ভয়েস**

---

## 🤖 AI Tools & External APIs Disclosure

In accordance with open-source and competition transparency guidelines, this project uses the following AI models, libraries, and APIs:

| Component | Purpose | Provider / Technology |
| :--- | :--- | :--- |
| **Local Disease Classifier** | Offline rice leaf disease detection & plant guard | **ONNX Runtime** (`model.onnx`, `plant_guard_model.onnx`) |
| **Crop & Species Identification** | Botanical plant/crop identification from leaf photos | **Pl@ntNet API v2** (`PLANTNET_API_KEY`) |
| **Object / Multi-Crop Detection** | Workspace-linked crop disease detection | **Roboflow API** (`ROBOFLOW_API_KEY`) |
| **AI কৃষিবিদ (Advisor & Vision)** | Bengali agricultural Q&A, yield/land analysis & leaf second-opinion | **Google Gemini API** (`google-genai`, `gemini-3.5-flash-lite`) |
| **Live Weather & Spray Alerts** | Division-level live temperature, rain probability & spray/irrigation advice | **Open-Meteo API** |
| **3D Visuals & Analytics** | Interactive 3D farm/plot visualizers & comparison charts | **Three.js**, **Chart.js**, **GSAP** |
| **Backend & Storage** | REST API, streaming endpoints & persistent local storage | **Python Flask**, **SQLite (`farming.db`)** |

---

## 🚀 Quick Start (Local)

```bash
pip install -r requirements.txt
# Configure .env with GEMINI_API_KEY, PLANTNET_API_KEY, ROBOFLOW_API_KEY
python app.py
```

Open **`http://127.0.0.1:8080`** in your browser.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
