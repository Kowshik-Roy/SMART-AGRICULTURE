// =========================================================================
// Smart Farming Bangladesh - Dashboard Telemetry, Charts, Sidebar & Settings
// =========================================================================
(function (global) {
  let marketChartInst = null;
  let productionChartInst = null;
  let profitChartInst = null;
  let lastSummaryData = null;

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function animateStatValue(id, targetNum, formatter) {
    const el = document.getElementById(id);
    if (!el) return;
    const end = Number(targetNum) || 0;
    if (global.SmartFarmPerf && global.SmartFarmPerf.isReducedMotion()) {
      el.textContent = formatter(end);
      return;
    }
    const startTime = performance.now();
    const duration = 650;
    function step(now) {
      const p = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = formatter(end * ease);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function showHeroInteractPopup(meta) {
    const box = document.getElementById('hero-object-toast');
    if (!box || !meta) return;
    document.getElementById('toast-title').textContent = meta.title || '';
    document.getElementById('toast-sub').textContent = meta.subtitle || '';
    const actBtn = document.getElementById('toast-action-btn');
    actBtn.textContent = meta.actionLabel || 'বিস্তারিত দেখুন';
    actBtn.onclick = () => {
      box.classList.remove('visible');
      if (typeof meta.onAction === 'function') meta.onAction();
    };
    box.classList.add('visible');
  }
  global.showHeroInteractPopup = showHeroInteractPopup;

  global.closeHeroToast = function () {
    const box = document.getElementById('hero-object-toast');
    if (box) box.classList.remove('visible');
  };

  global.updateIrrigationUI = function (isOn) {
    const badge = document.getElementById('card-irrigation-status');
    const btn = document.getElementById('card-irrigation-toggle');
    if (badge) {
      badge.textContent = isOn ? '🟢 পাম্প চালু (স্বয়ংক্রিয়)' : '⚪ পাম্প বন্ধ';
      badge.style.color = isOn ? '#4ade80' : '#cbd5e1';
    }
    if (btn) {
      btn.textContent = isOn ? '⏸️ সেচ বন্ধ করুন' : '▶️ সেচ চালু করুন';
    }
  };

  async function fetchSummary() {
    const div = document.getElementById('division')?.value || '';
    const url = div ? `/api/dashboard-summary?division=${encodeURIComponent(div)}` : '/api/dashboard-summary';
    if (typeof callBackend === 'function') {
      return await callBackend('get_full_dashboard_summary', url, [div], null, 'GET');
    }
    const resp = await fetch(url);
    return await resp.json();
  }

  function renderCharts(summary) {
    if (typeof Chart === 'undefined' || !summary) return;
    Chart.defaults.color = '#cbd5e1';
    Chart.defaults.borderColor = 'rgba(255,255,255,0.08)';

    // 1. Market Price Chart
    const mCtx = document.getElementById('chart-market');
    if (mCtx && summary.market && Array.isArray(summary.market.crops)) {
      if (marketChartInst) marketChartInst.destroy();
      const items = summary.market.crops;
      marketChartInst = new Chart(mCtx, {
        type: 'bar',
        data: {
          labels: items.map((c) => c.name.split(' ')[0]),
          datasets: [{
            label: 'বাজার দর (টাকা/মণ বা কেজি×৪০)',
            data: items.map((c) => (c.numeric && c.numeric < 200 ? c.numeric * 40 : (c.numeric || 1200))),
            backgroundColor: ['#4ade80', '#facc15', '#f59e0b', '#38bdf8', '#f87171', '#a78bfa', '#34d399'],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } }
        }
      });
    }

    // 2. Production Records Chart
    const pCtx = document.getElementById('chart-production');
    if (pCtx && summary.production) {
      if (productionChartInst) productionChartInst.destroy();
      const recs = (summary.production.records || []).slice(-6);
      const labels = recs.length ? recs.map((r) => r.crop || 'ফসল') : ['ধান', 'গম', 'ভুট্টা'];
      const vals = recs.length ? recs.map((r) => r.yield_kg || 0) : [45, 32, 28];
      productionChartInst = new Chart(pCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'ফলন (কেজি)',
            data: vals,
            borderColor: '#4ade80',
            backgroundColor: 'rgba(74, 222, 128, 0.22)',
            fill: true,
            tension: 0.35,
            pointRadius: 5,
            pointBackgroundColor: '#facc15'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } }
        }
      });
    }

    // 3. Profit vs Cost Chart (backed by last calculated profit or production/land estimate)
    const prCtx = document.getElementById('chart-profit');
    if (prCtx) {
      if (profitChartInst) profitChartInst.destroy();
      const saved = global._lastProfitSummary;
      const totKg = Number(summary.production?.total_yield_kg || 0);
      const estRevenue = saved ? saved.income : Math.max(24000, Math.round((totKg || 650) * 45));
      const estCost = saved ? saved.cost : Math.round(estRevenue * 0.56);
      const estNet = Math.max(0, estRevenue - estCost);
      profitChartInst = new Chart(prCtx, {
        type: 'doughnut',
        data: {
          labels: ['নীট লাভ (৳)', 'উৎপাদন খরচ (৳)'],
          datasets: [{
            data: [estNet, estCost],
            backgroundColor: ['#22c55e', '#f59e0b'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: { legend: { position: 'bottom' } }
        }
      });
    }
  }

  global.updateProfitChartUI = function (inc, cost) {
    if (!profitChartInst) return;
    const net = Math.max(0, (inc || 0) - (cost || 0));
    profitChartInst.data.datasets[0].data = [net, Math.max(0, cost || 0)];
    profitChartInst.update();
  };

  async function refreshDashboardSummary() {
    try {
      const data = await fetchSummary();
      lastSummaryData = data;
      if (!data) return;

      // Top bar farmer info & notification count
      if (data.farmer) {
        setText('top-farmer-name', data.farmer.name || 'স্মার্ট কৃষক');
        setText('top-farmer-loc', data.farmer.district || 'বাংলাদেশ');
      }
      const remCount = (data.reminders || []).length;
      const badge = document.getElementById('notif-badge-count');
      if (badge) {
        badge.textContent = remCount;
        badge.style.display = remCount > 0 ? 'inline-flex' : 'none';
      }

      // 8 Glassmorphism Dashboard Cards (with smooth count-up micro-interactions)
      if (data.land) {
        const dec = data.land.total_area || 0;
        const bigha = (dec / 33).toFixed(2);
        const acre = (dec / 100).toFixed(2);
        animateStatValue('card-land-val', dec, (v) => `${Math.round(v * 10) / 10} শতক`);
        setText('card-land-sub', `${data.land.total_plots}টি জমি • ${bigha} বিঘা (${acre} একর)`);
      }
      if (data.crop_health) {
        animateStatValue('card-health-val', data.crop_health.score, (v) => `${Math.round(v)}%`);
        setText('card-health-sub', `${data.crop_health.status} • ${data.crop_health.db_recommendations}টি ডেটাবেস তথ্য`);
      }
      if (data.weather) {
        setText('card-weather-val', `${data.weather.temp}`);
        setText('card-weather-sub', `${data.weather.division ? data.weather.division + ' • ' : ''}${data.weather.condition} • আর্দ্রতা ${data.weather.humidity}`);
      }
      if (data.market && data.market.crops && data.market.crops.length > 0) {
        const riceItem = data.market.crops[0];
        setText('card-market-val', riceItem.price);
        setText('card-market-sub', `${riceItem.name} • ${data.market.crops.length}টি ফসল হালনাগাদ`);
      }
      if (data.production) {
        const maund = data.production.total_maund !== undefined ? data.production.total_maund : (data.production.total_yield_kg / 40).toFixed(1);
        setText('card-prod-val', `${data.production.total_yield_kg} কেজি`);
        setText('card-prod-sub', `${maund} মণ • মোট ${data.production.total_records}টি ফসল রেকর্ড`);
      }
      if (data.irrigation) {
        setText('card-irrig-moisture', `আর্দ্রতা: ${data.irrigation.soil_moisture}`);
        global.updateIrrigationUI(global.HeroFarm3D ? global.HeroFarm3D.isIrrigationOn() : true);
      }

      renderCharts(data);
    } catch (err) {
      console.warn('Dashboard summary load failed:', err);
    }
  }
  global.refreshDashboardSummary = refreshDashboardSummary;

  // Dynamic Division -> District dropdown from SQLite farming.db
  async function loadDistrictsForDivision(division) {
    const sel = document.getElementById('district');
    if (!sel) return;
    try {
      const resp = await fetch(`/api/districts?division=${encodeURIComponent(division || '')}`);
      const data = await resp.json();
      const dists = data.districts || [];
      if (dists.length > 0) {
        sel.innerHTML = `<option value="">সকল জেলা (${dists.length}টি)</option>` +
          dists.map((d) => `<option value="${d}">${d}</option>`).join('');
      }
    } catch (_) {}
  }

  // Notifications & Reminders Modal (SQLite persistent)
  global.openNotificationsModal = async function () {
    if (typeof openModal !== 'function') return;
    let rems = [];
    try {
      const res = await fetch('/api/reminders');
      const data = await res.json();
      rems = data.reminders || [];
    } catch (_) {}

    const listHtml = rems.length
      ? rems.map((r) => `
          <div class="notif-item">
            <div>
              <div style="font-weight:700;color:#4ade80;">🔔 ${r.title}</div>
              <div style="font-size:0.82rem;color:#94a3b8;">তারিখ: ${r.remind_date || 'আজ'} • সময়: ${r.remind_time || '০৮:০০'}</div>
            </div>
            <button class="btn-3d red" style="padding:5px 10px;font-size:0.78rem;" onclick="deleteReminderUI(${r.id})">✕</button>
          </div>
        `).join('')
      : '<p style="color:#94a3b8;">কোনো কৃষি অনুস্মারক বা বিজ্ঞপ্তি নেই। নিচে নতুন রিমাইন্ডার যোগ করুন।</p>';

    openModal('🔔 কৃষি বিজ্ঞপ্তি ও অনুস্মারক', `
      <div class="feat-form" style="margin-bottom:14px;">
        <div class="field-box"><label for="quickRemTitle">কাজের নাম / বিবরণ</label><input id="quickRemTitle" class="feat-input" placeholder="যেমন: ধানে ইউরিয়া সার প্রয়োগ" /></div>
        <div class="field-box" style="max-width:170px;"><label for="quickRemDate">তারিখ</label><input id="quickRemDate" class="feat-input" type="date" /></div>
        <div class="field-box" style="max-width:130px;"><label for="quickRemTime">সময়</label><input id="quickRemTime" class="feat-input" type="time" value="07:30" /></div>
        <button class="btn-3d" onclick="addQuickReminderUI()">+ যোগ করুন</button>
      </div>
      <div id="notif-list-wrap">${listHtml}</div>
    `);
  };

  global.addQuickReminderUI = async function () {
    const title = (document.getElementById('quickRemTitle')?.value || '').trim();
    const date = document.getElementById('quickRemDate')?.value || '';
    const time = document.getElementById('quickRemTime')?.value || '07:30';
    if (!title) return;
    await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, date, time })
    });
    await refreshDashboardSummary();
    await global.openNotificationsModal();
  };

  global.deleteReminderUI = async function (id) {
    await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
    await refreshDashboardSummary();
    await global.openNotificationsModal();
  };

  // Settings Modal (Low / Medium / High Graphics + Language + Intel HD 620 Optimization)
  global.openSettingsModal = function () {
    if (typeof openModal !== 'function') return;
    const perf = global.SmartFarmPerf;
    const activeQ = perf ? perf.getQuality() : 'medium';
    const activeL = perf ? perf.getLang() : 'bn';
    openModal('⚙️ সিস্টেম ও গ্রাফিক্স সেটিংস', `
      <p style="color:#cbd5e1;margin-bottom:12px;">আপনার ডিভাইস ও ইন্টারনেট গতির সাথে মানানসই পারফরম্যান্স স্তর নির্বাচন করুন:</p>
      <div class="settings-grid">
        <div class="setting-option ${activeQ === 'low' ? 'active' : ''}" onclick="setGfxQualityUI('low')">
          <div style="font-weight:700;color:#4ade80;">⚡ লো (Low)</div>
          <div style="font-size:0.82rem;color:#cbd5e1;">সবচেয়ে দ্রুত লোডিং ও কম ডেটা/ব্যাটারি খরচ</div>
        </div>
        <div class="setting-option ${activeQ === 'medium' ? 'active' : ''}" onclick="setGfxQualityUI('medium')">
          <div style="font-weight:700;color:#facc15;">🌿 মিডিয়াম (Medium — প্রস্তাবিত)</div>
          <div style="font-size:0.82rem;color:#cbd5e1;">সুষম ভিজ্যুয়াল মান ও মসৃণ পারফরম্যান্স</div>
        </div>
        <div class="setting-option ${activeQ === 'high' ? 'active' : ''}" onclick="setGfxQualityUI('high')">
          <div style="font-weight:700;color:#38bdf8;">✨ হাই (High)</div>
          <div style="font-size:0.82rem;color:#cbd5e1;">সর্বোচ্চ ভিজ্যুয়াল ডিটেইল ও পূর্ণ শ্যাডো</div>
        </div>
      </div>
      <div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.12);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <b>🌐 ভাষা নির্বাচন (Language):</b>
          <span style="color:#94a3b8;font-size:0.86rem;margin-left:6px;">বর্তমান: ${activeL === 'bn' ? 'বাংলা' : 'English'}</span>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn-3d" style="padding:7px 14px;" onclick="setDashboardLang('bn')">🇧🇩 বাংলা</button>
          <button class="btn-3d orange" style="padding:7px 14px;" onclick="setDashboardLang('en')">🇬🇧 English</button>
        </div>
      </div>
    `);
  };

  global.setGfxQualityUI = function (lvl) {
    if (global.SmartFarmPerf) global.SmartFarmPerf.setQuality(lvl);
    const badge = document.getElementById('top-gfx-pill');
    if (badge) badge.textContent = lvl.toUpperCase();
    global.openSettingsModal();
  };

  const LANG_STRINGS = {
    bn: {
      heroTitle: 'স্মার্ট কৃষি পরিকল্পনা',
      heroSub: 'প্রযুক্তির সহায়তায় আধুনিক কৃষি, সমৃদ্ধ বাংলাদেশ',
      startBtn: '🚀 শুরু করুন',
      demoBtn: '🎬 ডেমো দেখুন',
      welcomeLabel: 'স্বাগতম,'
    },
    en: {
      heroTitle: 'Smart Farming Bangladesh',
      heroSub: 'Modern Agriculture Powered by Smart AI & Data',
      startBtn: '🚀 Get Started',
      demoBtn: '🎬 Watch Farm Tour',
      welcomeLabel: 'Welcome,'
    }
  };

  global.setDashboardLang = function (lang) {
    const clean = global.SmartFarmPerf ? global.SmartFarmPerf.setLang(lang) : lang;
    const dict = LANG_STRINGS[clean] || LANG_STRINGS.bn;
    setText('hero-main-heading', dict.heroTitle);
    setText('hero-main-subtitle', dict.heroSub);
    setText('hero-start-btn', dict.startBtn);
    setText('hero-demo-btn', dict.demoBtn);
    setText('top-welcome-label', dict.welcomeLabel);
    setText('lang-toggle-btn', clean === 'bn' ? '🌐 বাংলা' : '🌐 EN');
  };

  global.openHelpModal = function () {
    if (typeof openModal !== 'function') return;
    openModal('❓ সহায়তা ও ব্যবহার নির্দেশিকা', `
      <ul style="padding-left:20px;line-height:1.9;color:#e2e8f0;">
        <li><b>ইন্টারেক্টিভ খামার ভিউ:</b> মাউস ড্র্যাগ করে ঘোরান, স্ক্রল করে জুম করুন, এবং ধান/গম/ভুট্টা/গ্রিনহাউস/ড্রোন/ট্রাক্টরের ওপর ক্লিক করে তাৎক্ষণিক তথ্য দেখুন।</li>
        <li><b>সময় ও আবহাওয়া পরিবর্তন:</b> সকাল, দুপুর, সন্ধ্যা, রাত এবং রোদ, মেঘলা, বৃষ্টি, ঝোড়ো হাওয়া বোতামে ক্লিক করে পরিবেশ বদলান।</li>
        <li><b>ফসল পরিকল্পনা ও পরামর্শ:</b> বিভাগ, জেলা, মাটি ও মৌসুম বেছে "ফসলের পরামর্শ দেখুন" বাটনে ক্লিক করলে ডেটাবেস ও প্লট ভিউ একসাথে খুলবে।</li>
        <li><b>পাওয়ার সেভিং মোড:</b> ট্যাব বদলালে বা মডাল খুললে ব্যাকগ্রাউন্ড রেন্ডারিং স্বয়ংক্রিয়ভাবে বিরতি নেয়। প্রয়োজনে সেটিংস থেকে <b>Low</b> মোড বেছে নিন।</li>
      </ul>
    `);
  };

  // Sidebar Active State & Mobile Toggle
  global.toggleSidebar = function () {
    const sb = document.getElementById('app-sidebar');
    if (sb) sb.classList.toggle('open');
  };

  global.navToSection = function (sectionId, el) {
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
    if (el) el.classList.add('active');
    const sb = document.getElementById('app-sidebar');
    if (sb && window.innerWidth <= 992) sb.classList.remove('open');
    const target = document.getElementById(sectionId);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  global.handleHeroTimeClick = function (mode, btn) {
    document.querySelectorAll('.time-pill').forEach((b) => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    if (global.HeroFarm3D) global.HeroFarm3D.setTimeMode(mode);
  };

  global.handleHeroWeatherClick = function (mode, btn) {
    document.querySelectorAll('.weather-pill').forEach((b) => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    if (global.HeroFarm3D) global.HeroFarm3D.setWeatherMode(mode);
  };

  document.addEventListener('DOMContentLoaded', () => {
    const divEl = document.getElementById('division');
    if (divEl) {
      divEl.addEventListener('change', (e) => {
        loadDistrictsForDivision(e.target.value);
        refreshDashboardSummary();
      });
    }
    const qPill = document.getElementById('top-gfx-pill');
    if (qPill && global.SmartFarmPerf) {
      qPill.textContent = global.SmartFarmPerf.getQuality().toUpperCase();
    }
    if (global.SmartFarmPerf) {
      global.setDashboardLang(global.SmartFarmPerf.getLang());
    }
    refreshDashboardSummary();

    // Gentle GSAP entrance animations for KPI cards
    if (typeof gsap !== 'undefined' && (!global.SmartFarmPerf || !global.SmartFarmPerf.isReducedMotion())) {
      gsap.from('.kpi-card', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });
    }
  });
})(window);
