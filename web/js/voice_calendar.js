// =========================================================================
// Smart Farming Bangladesh - Bangla Voice Assistant, Seasonal Crop Calendar
// & Printable Digital Smart Farmer Card (Farmer-Friendly Standout Features)
// =========================================================================
(function (global) {
  const CROP_CALENDAR = [
    {
      crop: 'বোরো ধান (উফশী/ব্রি ধান-২৮, ২৯, ৯২)',
      season: 'রবি / শীত-বসন্ত',
      sow: 'নভেম্বর – ডিসেম্বর (বীজতলা)',
      care: 'রোপণের ১৫, ৩০ ও ৪৫ দিনে ইউরিয়া উপরি প্রয়োগ + আইল বেঁধে ৫ সেমি পানি',
      harvest: 'এপ্রিল – মে',
      remTitle: 'বোরো ধানের বীজতলা ও প্রথম সার প্রয়োগ'
    },
    {
      crop: 'আমন ধান (ব্রি ধান-৪৯, ৮৭)',
      season: 'খরিপ-২ / বর্ষা',
      sow: 'জুলাই – আগস্ট',
      care: 'বৃষ্টিনির্ভর জমি • কাইচ থোড় অবস্থায় পটাশ ও ইউরিয়া প্রয়োগ',
      harvest: 'নভেম্বর – ডিসেম্বর',
      remTitle: 'আমন ধানের চারা রোপণ ও আগাছা দমন'
    },
    {
      crop: 'গম (বারি গম-৩০, ৩২, ৩৩)',
      season: 'রবি / শীত',
      sow: '১৫ নভেম্বর – ৭ ডিসেম্বর',
      care: '১৭-২১ দিনে মুকুট শিকড় বের হলে ১ম সেচ + ৫৫ দিনে ২য় সেচ',
      harvest: 'মার্চ – এপ্রিল',
      remTitle: 'গম ক্ষেতে ১৭-২১ দিনের প্রথম সেচ দিন'
    },
    {
      crop: 'ভুট্টা (বারি হাইব্রিড ভুট্টা-৯, ১৬)',
      season: 'রবি ও খরিপ-১',
      sow: 'অক্টোবর – নভেম্বর / ফেব্রুয়ারি',
      care: 'হাঁটু উঁচু ও মোচা বের হওয়ার সময় সেচ এবং গোড়ায় মাটি তুলে দেওয়া',
      harvest: '১১০ – ১৩০ দিন পর',
      remTitle: 'ভুট্টার হাঁটু-উঁচু অবস্থায় ইউরিয়া ও সেচ'
    },
    {
      crop: 'আলু (ডায়মন্ড / অ্যাস্টেরিক্স)',
      season: 'রবি / শীত',
      sow: 'নভেম্বর',
      care: '৩০ দিনে ভেলি বেঁধে মাটি তোলা + নাবি ধসা রোধে নিয়মিত পর্যবেক্ষণ',
      harvest: 'ফেব্রুয়ারি – মার্চ (৮৫-৯০ দিন)',
      remTitle: 'আলুর গাছে ভেলি ও নাবি ধসা প্রতিরোধ স্প্রে'
    },
    {
      crop: 'মৌসুমি সবজি (টমেটো, বেগুন, বাঁধাকপি)',
      season: 'সারা বছর / রবি প্রধান',
      sow: 'সেপ্টেম্বর – নভেম্বর',
      care: 'মাচা তৈরি, জৈব সার ও ফেরোমন ফাঁদে পোকা দমন',
      harvest: '৬০ – ৮০ দিন পর',
      remTitle: 'সবজি বাগানে ফেরোমন ফাঁদ ও জৈব সার'
    }
  ];

  function showVoiceToast(msg, isErr = false) {
    let el = document.getElementById('voice-toast-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'voice-toast-banner';
      el.className = 'voice-toast';
      document.body.appendChild(el);
    }
    el.style.borderColor = isErr ? '#ef4444' : '#4ade80';
    el.innerHTML = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 4800);
  }

  global.speakBangla = function (text) {
    const clean = (text || '').replace(/<[^>]*>/g, ' ').trim();
    if (!clean) return;
    if (typeof window.speechSynthesis === 'undefined') {
      showVoiceToast('🔊 আপনার ব্রাউজারে ভয়েস প্লেব্যাক সমর্থিত নয় — স্ক্রিনে তথ্য দেখানো হচ্ছে।', true);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices() || [];
      const bnVoice = voices.find((v) => /bn/i.test(v.lang));
      if (bnVoice) utt.voice = bnVoice;
      utt.lang = bnVoice ? bnVoice.lang : 'bn-BD';
      utt.rate = 0.95;
      window.speechSynthesis.speak(utt);
      showVoiceToast(`🔊 পাঠ করা হচ্ছে: "${clean.slice(0, 65)}${clean.length > 65 ? '...' : ''}"`);
    } catch (_) {
      showVoiceToast('🔊 অডিও চালাতে সমস্যা হয়েছে।', true);
    }
  };

  function routeVoiceQuery(spoken) {
    const q = (spoken || '').toLowerCase();
    if (q.includes('আবহাওয়া') || q.includes('আবহাওয়া') || q.includes('বৃষ্টি') || q.includes('weather')) {
      if (typeof showWeather === 'function') showWeather();
      return;
    }
    if (q.includes('বাজার') || q.includes('দাম') || q.includes('দর') || q.includes('price')) {
      if (typeof showMarketPrices === 'function') showMarketPrices();
      return;
    }
    if (q.includes('সার') || q.includes('ইউরিয়া') || q.includes('ইউরিয়া')) {
      if (typeof openFeature === 'function') openFeature('সার ক্যালকুলেটর');
      return;
    }
    if (q.includes('রোগ') || q.includes('পোকা') || q.includes('স্ক্যান')) {
      if (typeof openFeature === 'function') openFeature('রোগ-বালাই');
      return;
    }
    if (q.includes('লাভ') || q.includes('খরচ') || q.includes('profit')) {
      if (typeof showProfitCalc === 'function') showProfitCalc();
      return;
    }
    if (q.includes('ট্রাক্টর') || q.includes('যন্ত্রপাতি')) {
      if (typeof openFeature === 'function') openFeature('যন্ত্রপাতি ভাড়া');
      return;
    }
    if (q.includes('ক্যালেন্ডার') || q.includes('পঞ্জিকা')) {
      global.openKrishiCalendarModal();
      return;
    }
    // Otherwise run smart crop search
    const inp = document.getElementById('cropSearchInput');
    if (inp) inp.value = spoken;
    if (typeof searchCrop === 'function') searchCrop();
  }

  global.startVoiceCommand = function () {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showVoiceToast('🎙️ আপনার ব্রাউজারে সরাসরি মাইক সমর্থিত নয় — নিচের ক্যালেন্ডার ও দ্রুত বোতাম ব্যবহার করুন।', true);
      global.openKrishiCalendarModal();
      return;
    }
    const rec = new SR();
    rec.lang = 'bn-BD';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    showVoiceToast('🎙️ কথা বলুন... (যেমন: "ধান", "আবহাওয়া", "বাজার দর", "সার", "রোগ")');

    rec.onresult = (e) => {
      const txt = (e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
      showVoiceToast(`✅ আপনি বলেছেন: <b>"${txt}"</b>`);
      routeVoiceQuery(txt);
    };
    rec.onerror = () => {
      showVoiceToast('🎙️ মাইক্রোফোন অনুমতি পাওয়া যায়নি বা কোনো কথা শোনা যায়নি।', true);
    };
    try {
      rec.start();
    } catch (_) {}
  };

  global.addCalendarReminder = async function (title) {
    const today = new Date().toISOString().split('T')[0];
    try {
      await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, date: today, time: '07:00' })
      });
      if (typeof global.refreshDashboardSummary === 'function') global.refreshDashboardSummary();
      showVoiceToast(`⏰ SQLite রিমাইন্ডার সেট হয়েছে: <b>${title}</b>`);
    } catch (_) {
      showVoiceToast('রিমাইন্ডার সেট করতে সমস্যা হয়েছে।', true);
    }
  };

  global.openKrishiCalendarModal = async function (filterSeason = 'সব') {
    if (typeof openModal !== 'function') return;
    let farmer = { name: 'স্মার্ট কৃষক', district: 'বাংলাদেশ', division: 'ঢাকা', phone: '১৬১২৩', land_area: 20 };
    try {
      const res = await fetch('/api/farmers');
      const d = await res.json();
      if (d.farmers && d.farmers.length) farmer = d.farmers[0];
    } catch (_) {}

    const list = filterSeason === 'সব'
      ? CROP_CALENDAR
      : CROP_CALENDAR.filter((c) => c.season.includes(filterSeason));

    const rows = list.map((c) => `
      <tr>
        <td><b>${c.crop}</b><div style="font-size:0.78rem;color:#fde047;">${c.season}</div></td>
        <td>${c.sow}</td>
        <td>${c.care}</td>
        <td>${c.harvest}</td>
        <td>
          <button class="btn-3d" style="padding:5px 10px;font-size:0.78rem;" onclick="addCalendarReminder('${c.remTitle}')">⏰ সেট</button>
          <button class="btn-3d orange" style="padding:5px 9px;font-size:0.78rem;margin-top:4px;" onclick="speakBangla('${c.crop}। বপন সময়: ${c.sow}। পরিচর্যা: ${c.care}')">🔊</button>
        </td>
      </tr>
    `).join('');

    openModal('🗓️ ফসল পঞ্জিকা, বাংলা ভয়েস ও ডিজিটাল কৃষক কার্ড', `
      <div class="krishi-card-banner">
        <div>
          <div style="font-size:0.76rem;color:#fde047;letter-spacing:0.04em;">🇧🇩 গণপ্রজাতন্ত্রী বাংলাদেশ • স্মার্ট কৃষি পাসবুক</div>
          <h3 style="color:#f0fdf4;margin:3px 0;">👨‍🌾 ${farmer.name}</h3>
          <div style="font-size:0.84rem;color:#cbd5e1;">এলাকা: ${farmer.division || ''}, ${farmer.district || 'বাংলাদেশ'} • নিবন্ধিত জমি: ${farmer.land_area || 0} শতক</div>
          <div style="font-size:0.78rem;color:#4ade80;margin-top:4px;">কার্ড আইডি: BD-AGRI-2026-${String(farmer.id || 101).padStart(4, '0')}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-3d" style="padding:8px 14px;font-size:0.84rem;" onclick="startVoiceCommand()">🎙️ মুখে বলুন</button>
          <button class="btn-3d orange" style="padding:8px 14px;font-size:0.84rem;" onclick="window.print()">🖨️ কার্ড প্রিন্ট</button>
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;">
        <button class="ctrl-pill ${filterSeason === 'সব' ? 'active' : ''}" onclick="openKrishiCalendarModal('সব')">সব মৌসুম</button>
        <button class="ctrl-pill ${filterSeason === 'রবি' ? 'active' : ''}" onclick="openKrishiCalendarModal('রবি')">❄️ রবি (শীত)</button>
        <button class="ctrl-pill ${filterSeason === 'খরিপ-১' ? 'active' : ''}" onclick="openKrishiCalendarModal('খরিপ-১')">☀️ খরিপ-১ (গ্রীষ্ম)</button>
        <button class="ctrl-pill ${filterSeason === 'খরিপ-২' ? 'active' : ''}" onclick="openKrishiCalendarModal('খরিপ-২')">🌧️ খরিপ-২ (বর্ষা)</button>
        <button class="ctrl-pill" onclick="speakBangla('আজকের কৃষি পরামর্শ: আবহাওয়া অনুকূলে আছে। বোরো বা আমন ধানে সুষম সার ও নিয়মিত সেচ বজায় রাখুন। জরুরি সাহায্যে ১৬১২৩ নম্বরে কল করুন।')">🔊 বাংলা নির্দেশনা শুনুন</button>
      </div>

      <div class="feat-table-wrap">
        <table class="feat-table">
          <thead><tr><th>ফসল ও মৌসুম</th><th>বপন/রোপণ</th><th>পরিচর্যা</th><th>সংগ্রহ</th><th>অ্যাকশন</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `);
  };

  // Bangladeshi Farmers' Instant Land & Weight Unit Converter (শতক ↔ কাঠা ↔ বিঘা ↔ একর ↔ হেক্টর & কেজি ↔ মণ)
  global.openUnitConverterModal = function () {
    if (typeof openModal !== 'function') return;
    openModal('📐 বাংলাদেশী জমি ও মণ কনভার্টার', `
      <div style="background:rgba(16,185,129,0.12);border:1px solid rgba(74,222,128,0.35);border-radius:14px;padding:14px;margin-bottom:14px;">
        <div style="font-weight:700;color:#4ade80;margin-bottom:10px;">🌍 জমির পরিমাপ রূপান্তর (১ বিঘা = ৩৩ শতক = ২০ কাঠা, ১ একর = ১০০ শতক)</div>
        <div class="feat-form" style="margin-bottom:10px;">
          <div class="field-box">
            <label for="convLandVal">জমির পরিমাণ (সংখ্যা লিখুন)</label>
            <input id="convLandVal" class="feat-input" type="number" value="33" step="0.1" oninput="updateUnitConverterUI()" />
          </div>
          <div class="field-box">
            <label for="convLandUnit">কোন একক থেকে রূপান্তর করবেন</label>
            <select id="convLandUnit" class="feat-select" onchange="updateUnitConverterUI()">
              <option value="decimal">শতক / ডিসিমেল</option>
              <option value="katha">কাঠা (১.৬৫ শতক)</option>
              <option value="bigha">বিঘা (৩৩ শতক)</option>
              <option value="acre">একর (১০০ শতক)</option>
              <option value="hectare">হেক্টর (২৪৭.১০৫ শতক)</option>
            </select>
          </div>
        </div>
        <div id="convLandOut" class="feat-stats"></div>
      </div>

      <div style="background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);border-radius:14px;padding:14px;">
        <div style="font-weight:700;color:#38bdf8;margin-bottom:10px;">⚖️ ওজন ও ফসলের হিসাব (১ মণ = ৪০ কেজি, ১ টন = ১০০০ কেজি)</div>
        <div class="feat-form" style="margin-bottom:10px;">
          <div class="field-box">
            <label for="convWtVal">ওজনের পরিমাণ (সংখ্যা লিখুন)</label>
            <input id="convWtVal" class="feat-input" type="number" value="10" step="0.5" oninput="updateUnitConverterUI()" />
          </div>
          <div class="field-box">
            <label for="convWtUnit">ওজনের একক নির্বাচন</label>
            <select id="convWtUnit" class="feat-select" onchange="updateUnitConverterUI()">
              <option value="maund">মণ (৪০ কেজি)</option>
              <option value="kg">কেজি</option>
              <option value="ton">মেট্রিক টন (১০০০ কেজি)</option>
            </select>
          </div>
        </div>
        <div id="convWtOut" class="feat-stats"></div>
      </div>
    `);
    global.updateUnitConverterUI();
  };

  global.updateUnitConverterUI = function () {
    const lv = Math.max(0, parseFloat(document.getElementById('convLandVal')?.value) || 0);
    const lu = document.getElementById('convLandUnit')?.value || 'decimal';
    let dec = lv;
    if (lu === 'katha') dec = lv * 1.65;
    else if (lu === 'bigha') dec = lv * 33;
    else if (lu === 'acre') dec = lv * 100;
    else if (lu === 'hectare') dec = lv * 247.105;

    const lOut = document.getElementById('convLandOut');
    if (lOut) {
      lOut.innerHTML = `
        <div class="stat-box-3d"><div class="val">${dec.toFixed(2)}</div><div class="lbl">শতক / ডিসিমেল</div></div>
        <div class="stat-box-3d"><div class="val">${(dec / 1.65).toFixed(2)}</div><div class="lbl">কাঠা</div></div>
        <div class="stat-box-3d"><div class="val">${(dec / 33).toFixed(2)}</div><div class="lbl">বিঘা</div></div>
        <div class="stat-box-3d"><div class="val">${(dec / 100).toFixed(3)}</div><div class="lbl">একর</div></div>
        <div class="stat-box-3d"><div class="val">${(dec / 247.105).toFixed(4)}</div><div class="lbl">হেক্টর</div></div>
      `;
    }

    const wv = Math.max(0, parseFloat(document.getElementById('convWtVal')?.value) || 0);
    const wu = document.getElementById('convWtUnit')?.value || 'maund';
    let kg = wv;
    if (wu === 'maund') kg = wv * 40;
    else if (wu === 'ton') kg = wv * 1000;

    const wOut = document.getElementById('convWtOut');
    if (wOut) {
      wOut.innerHTML = `
        <div class="stat-box-3d"><div class="val">${kg.toFixed(1)} কেজি</div><div class="lbl">মোট কিলোগ্রাম</div></div>
        <div class="stat-box-3d"><div class="val">${(kg / 40).toFixed(2)} মণ</div><div class="lbl">৪০ কেজি/মণ হিসাবে</div></div>
        <div class="stat-box-3d"><div class="val">${(kg / 1000).toFixed(3)} টন</div><div class="lbl">মেট্রিক টন</div></div>
      `;
    }
  };
})(window);
