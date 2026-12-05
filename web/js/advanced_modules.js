// =========================================================================
// Smart Farming Bangladesh - Advanced AI, Voice & Farmer Community Modules
// Upgrades Production Comparison+AI, Farmer Voice/Text Chat, Land AI Planner,
// Fertilizer+Pesticide AI, Local Machinery Providers & High-Yield Seed AI
// =========================================================================
(function (global) {
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatMoney(n) {
    return Math.round(Number(n) || 0).toLocaleString('bn-BD');
  }

  // =======================================================================
  // 1. PRODUCTION TRACKING: 1-Year vs Next-Year Graph, % Trend & Gemini AI
  // =======================================================================
  let prodCompareChart = null;

  global.loadProductionFeature = async function () {
    const data = await callBackend('get_production', '/api/production');
    global.renderProductionModal(data, false);
  };

  global.renderProductionModal = function (data, startWithRain = false) {
    const records = data.records || [];
    const comp = data.comparison || [];
    const totalYield = records.reduce((s, r) => s + (Number(r.yield_kg) || 0), 0);
    const totalMaund = (totalYield / 40).toFixed(1);
    const totalArea = records.reduce((s, r) => s + (Number(r.field_area) || 0), 0);
    const avgAcre = totalArea > 0 ? (totalYield / (totalArea / 100)).toFixed(1) : '0';

    const compCards = comp.map((c) => {
      const up = c.change_pct > 1;
      const down = c.change_pct < -1;
      const cls = up ? 'up' : down ? 'down' : 'flat';
      const arrow = up ? '⬆️ উন্নতি' : down ? '⬇️ অবনতি' : '➖ ' + c.trend;
      const diffTxt = c.prev_yield_per_acre > 0
        ? `${c.change_pct >= 0 ? '+' : ''}${c.change_pct}% (${c.prev_year}: ${c.prev_yield_per_bigha} → ${c.curr_year}: ${c.curr_yield_per_bigha} কেজি/বিঘা)`
        : `${c.curr_year}: ${c.curr_yield_per_bigha} কেজি/বিঘা (প্রাথমিক তথ্য)`;
      return `
        <div class="stat-box-3d">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <b>🌾 ${esc(c.crop)}</b>
            <span class="trend-pill ${cls}">${arrow}</span>
          </div>
          <div style="font-size:0.84rem;color:#cbd5e1;margin-top:6px;">${diffTxt}</div>
        </div>
      `;
    }).join('');

    const rows = records.map((r) => {
      const maund = r.yield_maund !== undefined ? r.yield_maund : ((r.yield_kg || 0) / 40).toFixed(2);
      return `
        <tr>
          <td><b>${esc(r.crop)}</b> <span style="font-size:0.75rem;color:#93c5fd;">(${esc(r.season || 'বোরো')} ${r.year || ''})</span></td>
          <td>${r.field_area} শতক (${((r.field_area || 0) / 33).toFixed(2)} বিঘা)</td>
          <td>${r.yield_kg} কেজি (${maund} মণ)</td>
          <td>${Number(r.yield_per_acre || 0).toFixed(1)} কেজি/একর</td>
          <td>${esc(r.notes || (r.date || '').split(' ')[0])}</td>
          <td><button class="btn-3d red" style="padding:4px 8px;font-size:0.75rem;" onclick="deleteProductionRow(${r.id})">✕</button></td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="6">কোনো রেকর্ড পাওয়া যায়নি</td></tr>';

    openModal('🌱 উৎপাদন ট্র্যাকিং, বার্ষিক তুলনা ও AI বিশ্লেষণ', `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:10px;flex-wrap:wrap;">
        <span id="paddyStageBadge" style="font-size:0.9rem;font-weight:600;color:#86efac;background:rgba(34,197,94,0.16);padding:6px 14px;border-radius:999px;border:1px solid rgba(74,222,128,0.35);">🌱 ধাপ ১: কচি চারা গজাচ্ছে...</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;background:linear-gradient(135deg,#0ea5e9,#0284c7);" onclick="if(typeof triggerPaddyWatering==='function') triggerPaddyWatering()">💧 বৃদ্ধি অ্যানিমেশন</button>
          <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;background:linear-gradient(135deg,#2563eb,#7c3aed);" onclick="analyzeProductionAI()">🤖 AI কৃষিবিদ ফলন বিশ্লেষণ</button>
        </div>
      </div>

      <canvas id="prod-3d-canvas" class="mini-3d-stage"></canvas>

      <div class="feat-stats">
        <div class="stat-box-3d"><div class="val">${records.length} টি রেকর্ড</div><div class="lbl">গড় ফলন ${avgAcre} কেজি/একর</div></div>
        <div class="stat-box-3d"><div class="val">${totalArea} শতক</div><div class="lbl">${(totalArea / 33).toFixed(2)} বিঘা মোট চাষ</div></div>
        <div class="stat-box-3d"><div class="val">${totalYield} কেজি</div><div class="lbl">${totalMaund} মণ মোট ফলন</div></div>
      </div>

      <div style="background:rgba(15,23,42,0.72);border:1px solid rgba(74,222,128,0.28);border-radius:14px;padding:12px;margin-bottom:12px;">
        <div style="font-weight:700;color:#fde047;margin-bottom:8px;">📊 বিগত বছর বনাম পরবর্তী/চলতি বছরের ফলন তুলনা (কেজি/একর)</div>
        <div style="height:210px;position:relative;"><canvas id="prodCompareChartCanvas"></canvas></div>
        ${compCards ? `<div class="feat-stats" style="margin-top:10px;margin-bottom:0;">${compCards}</div>` : ''}
      </div>

      <div id="prodAIInsightBox" class="ai-insight-box" style="display:none;"></div>

      <div class="feat-form">
        <div class="field-box">
          <label for="prodCrop">ফসলের নাম</label>
          <input id="prodCrop" class="feat-input" placeholder="যেমন: ধান, আলু, ভুট্টা" />
        </div>
        <div class="field-box">
          <label for="prodSeason">মৌসুম</label>
          <select id="prodSeason" class="feat-select">
            <option value="বোরো">বোরো মৌসুম</option>
            <option value="আমন">আমন মৌসুম</option>
            <option value="রবি">রবি (শীত)</option>
            <option value="খরিপ-১">খরিপ-১ (গ্রীষ্ম)</option>
          </select>
        </div>
        <div class="field-box">
          <label for="prodYear">ফসল তোলার বছর</label>
          <input id="prodYear" class="feat-input" type="number" placeholder="2026" value="2026" />
        </div>
        <div class="field-box">
          <label for="prodArea">জমির পরিমাণ (শতক)</label>
          <input id="prodArea" class="feat-input" type="number" placeholder="৩৩ শতক = ১ বিঘা" value="33" />
        </div>
        <div class="field-box">
          <label for="prodYield">মোট ফলন (কেজি)</label>
          <input id="prodYield" class="feat-input" type="number" placeholder="যেমন: 920" />
        </div>
        <div class="field-box">
          <label for="prodNote">ফসলের জাত / মন্তব্য</label>
          <input id="prodNote" class="feat-input" placeholder="যেমন: ব্রি ধান-৯২" />
        </div>
        <button class="btn-3d" onclick="saveProduction()">+ রেকর্ড যোগ করুন</button>
      </div>

      <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>ফসল ও মৌসুম</th><th>জমি</th><th>ফলন (কেজি/মণ)</th><th>প্রতি একর</th><th>বিবরণ</th><th>মুছুন</th></tr></thead><tbody>${rows}</tbody></table></div>
    `);

    if (typeof render3DProductionChart === 'function') {
      render3DProductionChart('prod-3d-canvas', records, startWithRain);
    }
    renderProductionComparisonChart(comp);
  };

  function renderProductionComparisonChart(comp) {
    const ctx = document.getElementById('prodCompareChartCanvas');
    if (!ctx || typeof Chart === 'undefined') return;
    if (prodCompareChart) prodCompareChart.destroy();
    const labels = comp.length ? comp.map((c) => `${c.crop}`) : ['ধান', 'আলু'];
    const prevVals = comp.length ? comp.map((c) => c.prev_yield_per_acre || 0) : [2100, 8400];
    const currVals = comp.length ? comp.map((c) => c.curr_yield_per_acre || 0) : [2650, 10200];

    prodCompareChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'পূর্ববর্তী বছর (কেজি/একর)', data: prevVals, backgroundColor: '#f59e0b', borderRadius: 6 },
          { label: 'পরবর্তী/চলতি বছর (কেজি/একর)', data: currVals, backgroundColor: '#22c55e', borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'top', labels: { color: '#e2e8f0' } } },
        scales: { y: { beginAtZero: true, ticks: { color: '#cbd5e1' } }, x: { ticks: { color: '#e2e8f0' } } }
      }
    });
  }

  global.saveProduction = async function () {
    const crop = document.getElementById('prodCrop')?.value.trim();
    const season = document.getElementById('prodSeason')?.value || 'বোরো';
    const year = parseInt(document.getElementById('prodYear')?.value, 10) || 2026;
    const area = parseFloat(document.getElementById('prodArea')?.value);
    const yld = parseFloat(document.getElementById('prodYield')?.value);
    const notes = document.getElementById('prodNote')?.value.trim() || '';
    if (!crop || isNaN(area) || area <= 0 || isNaN(yld)) return alert('ফসল, সঠিক জমি (শতক) ও ফলন (কেজি) দিন');
    const data = await callBackend(
      'add_production',
      '/api/production',
      [crop, area, yld, notes, season, year],
      { crop, field_area: area, yield_kg: yld, notes, season, year }
    );
    if (typeof global.refreshDashboardSummary === 'function') global.refreshDashboardSummary();
    global.renderProductionModal(data, true);
  };

  global.analyzeProductionAI = async function () {
    const box = document.getElementById('prodAIInsightBox');
    if (!box) return;
    box.style.display = 'block';
    box.innerHTML = '🤖 AI কৃষিবিদ আপনার জমির পূর্ববর্তী ও বর্তমান বছরের উৎপাদন ডেটা বিশ্লেষণ করছে...';
    try {
      const division = document.getElementById('division')?.value || 'বাংলাদেশ';
      const r = await fetch('/api/production/ai-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ division })
      });
      const res = await r.json();
      if (!res.success) {
        box.innerHTML = `<span style="color:#f87171;">⚠️ ${esc(res.error)}</span>`;
        return;
      }
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <b style="color:#4ade80;">✨ AI কৃষিবিদের ফলন ও লাভ বিশ্লেষণ:</b>
          <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla(document.getElementById('prodAIText').innerText)">🔊 বাংলায় শুনুন</button>
        </div>
        <div id="prodAIText" style="white-space:pre-wrap;line-height:1.7;color:#f0fdf4;">${esc(res.analysis)}</div>
      `;
    } catch (e) {
      box.innerHTML = `<span style="color:#f87171;">❌ ত্রুটি: ${esc(e.message)}</span>`;
    }
  };

  // =======================================================================
  // 2. FARMER PROFILE & NEARBY FARMERS VOICE + TEXT COMMUNITY CHAT
  // =======================================================================
  let mediaRecorder = null;
  let audioChunks = [];
  let pendingAudioB64 = '';
  let pendingAudioMime = '';
  let cachedCommunityMessages = [];

  global.loadFarmerProfileFeature = async function () {
    const data = await callBackend('get_farmers', '/api/farmers');
    global.renderFarmerModal(data, false);
  };

  function renderChatMessagesHtml(messages) {
    if (!messages || !messages.length) {
      return '<div style="color:#94a3b8;text-align:center;padding:16px;">এখনো কোনো বার্তা নেই। নিচে লিখে বা ভয়েস রেকর্ড করে আলোচনা শুরু করুন!</div>';
    }
    return messages.map((m) => `
      <div class="comm-msg">
        <div class="comm-msg-head">
          <span>👨‍🌾 <b>${esc(m.sender_name)}</b> <span class="comm-dist-pill">📍 ${esc(m.district)}</span></span>
          <span style="font-size:0.74rem;color:#fde047;">${esc(m.topic)} • ${esc((m.created_at || '').split(' ')[0])}</span>
        </div>
        ${m.message_text ? `<div class="comm-msg-body">${esc(m.message_text)}</div>` : ''}
        ${m.audio_b64 ? `<audio controls style="width:100%;height:34px;margin-top:6px;" src="data:${esc(m.audio_mime || 'audio/webm')};base64,${m.audio_b64}"></audio>` : ''}
        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
          ${m.message_text ? `<button class="ctrl-pill" style="font-size:0.74rem;" onclick="if(window.speakBangla) speakBangla('${esc(m.sender_name)} বলেছেন: ${esc(m.message_text).replace(/'/g, '')}')">🔊 শুনুন</button>` : ''}
          ${m.message_text ? `<button class="ctrl-pill" style="font-size:0.74rem;border-color:#38bdf8;color:#7dd3fc;" onclick="askCommunityAIHelp('${esc(m.message_text).replace(/'/g, '')}', '${esc(m.district).replace(/'/g, '')}')">🤖 AI সমাধান</button>` : ''}
        </div>
      </div>
    `).join('');
  }

  global.renderFarmerModal = function (data, triggerPulse = false) {
    const farmers = data.farmers || [];
    if (Array.isArray(data.messages)) cachedCommunityMessages = data.messages;
    const messages = Array.isArray(data.messages) ? data.messages : cachedCommunityMessages;
    const latestName = farmers.length ? farmers[0].name : 'স্মার্ট কৃষক';
    const districtOpts = ['সব', ...new Set(farmers.map((f) => f.district).filter(Boolean))];
    const rows = farmers.map((f) => `
      <tr>
        <td><b>${esc(f.name)}</b><div style="font-size:0.76rem;color:#93c5fd;">${esc(f.additional_info || 'অভিজ্ঞ কৃষক')}</div></td>
        <td>📞 ${esc(f.phone)}</td>
        <td>${esc(f.division)}, ${esc(f.district)}</td>
        <td>${f.land_area} শতক (${((f.land_area || 0) / 33).toFixed(1)} বিঘা)</td>
      </tr>
    `).join('') || '<tr><td colspan="4">কোনো কৃষক নিবন্ধিত নেই</td></tr>';

    openModal('👨‍🌾 কৃষক প্রোফাইল ও আশেপাশের কৃষক কমিউনিটি চ্যাট (ভয়েস + টেক্সট)', `
      <div class="adv-tabs">
        <button class="ctrl-pill active" id="tabBtnChat" onclick="switchFarmerTab('chat')">💬 আশেপাশের কৃষক চ্যাট ও ভয়েস</button>
        <button class="ctrl-pill" id="tabBtnProf" onclick="switchFarmerTab('profile')">👨‍🌾 প্রোফাইল ও খামারবাড়ি</button>
      </div>

      <div id="farmerTabChat">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span style="font-size:0.84rem;color:#86efac;">🎙️ ভয়েস মেসেজ পাঠান, মুখে বলে বাংলায় লিখুন অথবা অন্য কৃষকের সমস্যার সমাধান দিন</span>
          <select id="commFilterDist" class="feat-select" style="max-width:170px;" onchange="reloadCommunityChat(this.value)">
            ${districtOpts.map((d) => `<option value="${esc(d)}">এলাকা: ${esc(d)}</option>`).join('')}
          </select>
        </div>

        <div id="commChatBox" class="comm-chat-box">${renderChatMessagesHtml(messages)}</div>
        <div id="commAISolutionBox" class="ai-insight-box" style="display:none;margin-top:8px;"></div>

        <div class="feat-form" style="margin-top:10px;margin-bottom:8px;">
          <div class="field-box">
            <label for="commSender">আপনার নাম</label>
            <input id="commSender" class="feat-input" placeholder="নাম লিখুন" value="${esc(latestName)}" />
          </div>
          <div class="field-box">
            <label for="commDistrict">আপনার জেলা / এলাকা</label>
            <input id="commDistrict" class="feat-input" placeholder="যেমন: বগুড়া" value="${esc(farmers[0]?.district || 'গাজীপুর')}" />
          </div>
          <div class="field-box">
            <label for="commTopic">আলোচনার বিষয়</label>
            <input id="commTopic" class="feat-input" placeholder="যেমন: ধানের পোকা" value="মাঠের সমস্যা" />
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="commMsgInput" class="feat-input" style="flex:1;min-width:200px;" placeholder="সমস্যা বা পরামর্শ লিখুন অথবা 🗣️ স্পিচ বাটনে বলুন..." onkeydown="if(event.key==='Enter') sendCommunityChatMsg()" />
          <button type="button" class="btn-3d orange" style="padding:8px 12px;font-size:0.84rem;" onclick="dictateBanglaInto('commMsgInput')">🗣️ বলে লিখুন</button>
          <button type="button" id="commVoiceRecBtn" class="btn-3d" style="padding:8px 12px;font-size:0.84rem;background:linear-gradient(135deg,#dc2626,#b91c1c);" onclick="toggleVoiceRecordMsg()">🎙️ ভয়েস রেকর্ড</button>
          <button type="button" class="btn-3d" style="padding:8px 16px;" onclick="sendCommunityChatMsg()">📤 পাঠান</button>
        </div>
        <div id="commAudioPreview" style="margin-top:6px;font-size:0.82rem;color:#fde047;"></div>
      </div>

      <div id="farmerTabProfile" style="display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
          <button class="btn-3d" style="padding:7px 14px;font-size:0.85rem;" onclick="if(typeof triggerFarmerGreeting==='function') triggerFarmerGreeting(false)">👋 কৃষককে সালাম দিন</button>
          <button class="btn-3d orange" style="padding:7px 14px;font-size:0.85rem;" onclick="farmerSoundEnabled=!farmerSoundEnabled; this.textContent=farmerSoundEnabled ? '🔊 সাউন্ড চালু' : '🔇 সাউন্ড বন্ধ';">${typeof farmerSoundEnabled !== 'undefined' && farmerSoundEnabled ? '🔊 সাউন্ড চালু' : '🔇 সাউন্ড বন্ধ'}</button>
        </div>
        <canvas id="farmer-3d-canvas" class="mini-3d-stage"></canvas>
        <div class="feat-stats">
          <div class="stat-box-3d"><div class="val">${data.total_farmers || farmers.length}</div><div class="lbl">নিবন্ধিত কৃষক</div></div>
          <div class="stat-box-3d"><div class="val">${data.total_land || 0} শতক</div><div class="lbl">${((data.total_land || 0) / 33).toFixed(1)} বিঘা সম্মিলিত জমি</div></div>
        </div>
        <div class="feat-form">
          <div class="field-box"><label for="fName">কৃষকের নাম</label><input id="fName" class="feat-input" placeholder="পুরো নাম" /></div>
          <div class="field-box"><label for="fPhone">মোবাইল নম্বর</label><input id="fPhone" class="feat-input" placeholder="০১৭XX-XXXXXX" /></div>
          <div class="field-box"><label for="fDiv">বিভাগ</label><input id="fDiv" class="feat-input" placeholder="যেমন: ঢাকা" /></div>
          <div class="field-box"><label for="fDist">জেলা</label><input id="fDist" class="feat-input" placeholder="যেমন: গাজীপুর" /></div>
          <div class="field-box"><label for="fLand">মোট কৃষি জমি (শতক)</label><input id="fLand" class="feat-input" type="number" placeholder="যেমন: 66" /></div>
          <button class="btn-3d" onclick="saveFarmer()">+ প্রোফাইল সেভ</button>
        </div>
        <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>কৃষক</th><th>ফোন</th><th>এলাকা</th><th>মোট জমি</th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>
    `);

    const box = document.getElementById('commChatBox');
    if (box) box.scrollTop = box.scrollHeight;
    if (triggerPulse) global.switchFarmerTab('profile');
    if (typeof render3DFarmsteadDiorama === 'function') {
      render3DFarmsteadDiorama('farmer-3d-canvas', latestName, triggerPulse);
    }
  };

  global.switchFarmerTab = function (tab) {
    const cBox = document.getElementById('farmerTabChat');
    const pBox = document.getElementById('farmerTabProfile');
    const bChat = document.getElementById('tabBtnChat');
    const bProf = document.getElementById('tabBtnProf');
    if (tab === 'profile') {
      if (cBox) cBox.style.display = 'none';
      if (pBox) pBox.style.display = 'block';
      bChat?.classList.remove('active');
      bProf?.classList.add('active');
    } else {
      if (cBox) cBox.style.display = 'block';
      if (pBox) pBox.style.display = 'none';
      bChat?.classList.add('active');
      bProf?.classList.remove('active');
    }
  };

  global.reloadCommunityChat = async function (district = '') {
    const q = district && district !== 'সব' ? `?district=${encodeURIComponent(district)}` : '';
    const r = await fetch('/api/community/messages' + q);
    const data = await r.json();
    const box = document.getElementById('commChatBox');
    if (box) {
      box.innerHTML = renderChatMessagesHtml(data.messages || []);
      box.scrollTop = box.scrollHeight;
    }
  };

  global.dictateBanglaInto = function (inputId) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert('দুঃখিত, এই ব্রাউজারে বাংলা ভয়েস টাইপিং সাপোর্ট নেই। অনুগ্রহ করে টাইপ করুন বা ভয়েস রেকর্ড ব্যবহার করুন।');
    const rec = new SR();
    rec.lang = 'bn-BD';
    rec.interimResults = false;
    rec.onresult = (e) => {
      const txt = (e.results?.[0]?.[0]?.transcript) || '';
      const inp = document.getElementById(inputId);
      if (inp && txt) inp.value = (inp.value ? inp.value + ' ' : '') + txt;
    };
    rec.start();
  };

  global.toggleVoiceRecordMsg = async function () {
    const btn = document.getElementById('commVoiceRecBtn');
    const prev = document.getElementById('commAudioPreview');
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      if (btn) {
        btn.textContent = '🎙️ ভয়েস রেকর্ড';
        btn.classList.remove('mic-recording');
      }
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return alert('এই ডিভাইসে অডিও রেকর্ডিং সমর্থিত নয় — "🗣️ বলে লিখুন" বা টাইপ করে পাঠান।');
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunks.push(ev.data);
      };
      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
        pendingAudioMime = blob.type || 'audio/webm';
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || '');
          pendingAudioB64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
          if (prev) prev.innerHTML = '✅ ভয়েস রেকর্ড প্রস্তুত! এখন "📤 পাঠান" বাটনে ক্লিক করুন।';
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorder.start();
      if (btn) {
        btn.textContent = '⏹️ থামান';
        btn.classList.add('mic-recording');
      }
      if (prev) prev.innerHTML = '🔴 ভয়েস রেকর্ড চলছে... কথা বলে "⏹️ থামান" চাপুন।';
    } catch (err) {
      alert('মাইক্রোফোন অনুমতি পাওয়া যায়নি: ' + err.message);
    }
  };

  global.sendCommunityChatMsg = async function () {
    const sender_name = document.getElementById('commSender')?.value.trim() || 'স্মার্ট কৃষক';
    const district = document.getElementById('commDistrict')?.value.trim() || 'বাংলাদেশ';
    const topic = document.getElementById('commTopic')?.value.trim() || 'মাঠের সমস্যা';
    const message_text = document.getElementById('commMsgInput')?.value.trim() || '';
    if (!message_text && !pendingAudioB64) return alert('বার্তা লিখুন অথবা ভয়েস রেকর্ড করুন।');
    const r = await fetch('/api/community/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender_name, district, topic, message_text,
        audio_b64: pendingAudioB64, audio_mime: pendingAudioMime
      })
    });
    const res = await r.json();
    if (!res.success) return alert(res.error || 'পাঠানো যায়নি');
    pendingAudioB64 = '';
    pendingAudioMime = '';
    if (document.getElementById('commMsgInput')) document.getElementById('commMsgInput').value = '';
    if (document.getElementById('commAudioPreview')) document.getElementById('commAudioPreview').innerHTML = '';
    const box = document.getElementById('commChatBox');
    if (box) {
      box.innerHTML = renderChatMessagesHtml(res.messages || []);
      box.scrollTop = box.scrollHeight;
    }
  };

  global.askCommunityAIHelp = async function (question, district) {
    const box = document.getElementById('commAISolutionBox');
    if (!box) return;
    box.style.display = 'block';
    box.innerHTML = '🤖 AI কৃষিবিদ এই সমস্যার দ্রুত সমাধান খুঁজছে...';
    const r = await fetch('/api/community/ai-reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, district })
    });
    const res = await r.json();
    if (!res.success) {
      box.innerHTML = `<span style="color:#f87171;">⚠️ ${esc(res.error)}</span>`;
      return;
    }
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
        <b style="color:#38bdf8;">🤖 AI কৃষিবিদের তাৎক্ষণিক সমাধান:</b>
        <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla(document.getElementById('commAIText').innerText)">🔊 শুনুন</button>
      </div>
      <div id="commAIText" style="white-space:pre-wrap;line-height:1.65;">${esc(res.analysis)}</div>
    `;
  };

  // =======================================================================
  // 3. LAND MAPPING: Multi-Plot Manager + AI Seasonal Planner (Voice+Text)
  // =======================================================================
  global.loadLandMappingFeature = async function () {
    const data = await callBackend('get_land_plots', '/api/land-plots');
    global.renderLandModal(data);
  };

  global.renderLandModal = function (data) {
    const plots = data.plots || [];
    const summary = data.summary || { total_plots: 0, total_area: 0 };
    const totalDec = summary.total_area || 0;
    const totalBigha = summary.total_bigha !== undefined ? summary.total_bigha : (totalDec / 33).toFixed(2);
    const totalAcre = summary.total_acre !== undefined ? summary.total_acre : (totalDec / 100).toFixed(2);
    const rows = plots.map((p) => `
      <tr>
        <td><b>${esc(p.name)}</b><div style="font-size:0.75rem;color:#93c5fd;">${esc(p.elevation || 'মাঝারি জমি')} • সেচ: ${esc(p.irrigation_source || 'নলকূপ')}</div></td>
        <td>${p.area} শতক (${((p.area || 0) / 33).toFixed(2)} বিঘা)</td>
        <td>${esc(p.location)}</td>
        <td>${esc(p.soil_type)}</td>
        <td>${esc(p.current_crop)}</td>
        <td><button class="btn-3d red" style="padding:4px 8px;font-size:0.75rem;" onclick="deleteLandRow(${p.id})">✕</button></td>
      </tr>
    `).join('') || '<tr><td colspan="6">কোনো প্লট যোগ করা হয়নি</td></tr>';

    openModal('🗺️ জমির ম্যাপিং, AI ফসল-পরিকল্পনা ও ভয়েস সহায়তা', `
      <canvas id="land-3d-canvas" class="mini-3d-stage"></canvas>
      <div class="feat-stats">
        <div class="stat-box-3d"><div class="val">${summary.total_plots} টি প্লট</div><div class="lbl">প্রতিটি প্লটের মানচিত্র</div></div>
        <div class="stat-box-3d"><div class="val">${totalDec} শতক</div><div class="lbl">${totalBigha} বিঘা • ${totalAcre} একর</div></div>
      </div>

      <div class="ai-upload-card">
        <div style="font-weight:700;color:#fde047;margin-bottom:8px;">🤖 AI জমি বিশেষজ্ঞ — কোথায় কী ও কোন সময়ে চাষ করবেন? (ভয়েস + টেক্সট)</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="landAIQuestion" class="feat-input" style="flex:1;min-width:200px;" placeholder="প্রশ্ন করুন (যেমন: আমার ৪ বিঘা জমিতে কোন প্লটে কী চাষ করলে বেশি লাভ?)" onkeydown="if(event.key==='Enter') askLandAI()" />
          <button type="button" class="btn-3d orange" style="padding:8px 12px;font-size:0.84rem;" onclick="dictateBanglaInto('landAIQuestion')">🎙️ মুখে বলুন</button>
          <button type="button" class="btn-3d" style="padding:8px 16px;" onclick="askLandAI()">✨ AI পরিকল্পনা দেখুন</button>
        </div>
        <div id="landAIResultBox" class="ai-insight-box" style="display:none;margin-top:10px;"></div>
      </div>

      <div class="feat-form">
        <div class="field-box"><label for="lName">জমির / প্লটের নাম</label><input id="lName" class="feat-input" placeholder="যেমন: দক্ষিণ মাঠ" /></div>
        <div class="field-box"><label for="lArea">জমির আকার (শতক)</label><input id="lArea" class="feat-input" type="number" placeholder="৩৩ শতক = ১ বিঘা" /></div>
        <div class="field-box"><label for="lLoc">অবস্থান / গ্রাম</label><input id="lLoc" class="feat-input" placeholder="যেমন: গাজীপুর" /></div>
        <div class="field-box">
          <label for="lSoil">মাটির ধরন</label>
          <select id="lSoil" class="feat-select">
            <option value="দোআঁশ">দোআঁশ</option>
            <option value="বেলে দোআঁশ">বেলে দোআঁশ</option>
            <option value="এঁটেল দোআঁশ">এঁটেল দোআঁশ</option>
            <option value="পলি">পলি</option>
          </select>
        </div>
        <div class="field-box">
          <label for="lElev">জমির উচ্চতা</label>
          <select id="lElev" class="feat-select">
            <option value="মাঝারি জমি">মাঝারি জমি</option>
            <option value="উঁচু জমি">উঁচু জমি (সবজি/ভুট্টা/আলু)</option>
            <option value="নিচু জমি">নিচু জমি (ধান)</option>
          </select>
        </div>
        <div class="field-box"><label for="lCrop">বর্তমান ফসল</label><input id="lCrop" class="feat-input" placeholder="যেমন: বোরো ধান" /></div>
        <button class="btn-3d" onclick="saveLandPlot()">+ প্লট যোগ করুন</button>
      </div>
      <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>প্লট ও ধরন</th><th>এলাকা</th><th>অবস্থান</th><th>মাটি</th><th>ফসল</th><th>মুছুন</th></tr></thead><tbody>${rows}</tbody></table></div>
    `);

    if (typeof render3DLandMap === 'function') {
      render3DLandMap('land-3d-canvas', plots);
    }
  };

  global.saveLandPlot = async function () {
    const name = document.getElementById('lName')?.value.trim();
    const area = parseFloat(document.getElementById('lArea')?.value);
    const location = document.getElementById('lLoc')?.value.trim() || 'বাংলাদেশ';
    const soil_type = document.getElementById('lSoil')?.value || 'দোআঁশ';
    const elevation = document.getElementById('lElev')?.value || 'মাঝারি জমি';
    const current_crop = document.getElementById('lCrop')?.value.trim() || 'ধান';
    if (!name || isNaN(area) || area <= 0) return alert('প্লটের নাম ও সঠিক এলাকা (শতক) দিন');
    const resp = await fetch('/api/land-plots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, area, location, soil_type, current_crop, elevation })
    });
    const data = await resp.json();
    if (typeof global.refreshDashboardSummary === 'function') global.refreshDashboardSummary();
    global.renderLandModal(data);
  };

  global.askLandAI = async function () {
    const box = document.getElementById('landAIResultBox');
    if (!box) return;
    box.style.display = 'block';
    box.innerHTML = '🤖 AI কৃষিবিদ আপনার সব প্লটের মাটি, উচ্চতা ও মৌসুম বিশ্লেষণ করে পরিকল্পনা তৈরি করছে...';
    const question = document.getElementById('landAIQuestion')?.value.trim() || '';
    const division = document.getElementById('division')?.value || 'ঢাকা';
    const district = document.getElementById('district')?.value || '';
    try {
      const r = await fetch('/api/land-plots/ai-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, division, district })
      });
      const res = await r.json();
      if (!res.success) {
        box.innerHTML = `<span style="color:#f87171;">⚠️ ${esc(res.error)}</span>`;
        return;
      }
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <b style="color:#4ade80;">✨ আপনার জমির স্মার্ট AI চাষাবাদ পরিকল্পনা:</b>
          <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla(document.getElementById('landAIText').innerText)">🔊 বাংলায় শুনুন</button>
        </div>
        <div id="landAIText" style="white-space:pre-wrap;line-height:1.7;">${esc(res.analysis)}</div>
      `;
    } catch (e) {
      box.innerHTML = `<span style="color:#f87171;">❌ ত্রুটি: ${esc(e.message)}</span>`;
    }
  };

  // =======================================================================
  // 4. FERTILIZER & PESTICIDE AI CALCULATOR (1 Bigha Details + Dosage)
  // =======================================================================
  global.loadFertilizerFeature = function () {
    const defaultSoil = document.getElementById('soil')?.value || 'দোআঁশ';
    openModal('🧪 স্মার্ট সার, বালাইনাশক ও AI প্রেসক্রিপশন ক্যালকুলেটর', `
      <div style="display:flex;justify-content:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
        <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#2563eb,#1d4ed8);" onclick="if(typeof applyFertilizerType==='function') applyFertilizerType('urea')">🔵 ইউরিয়া</button>
        <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#16a34a,#15803d);" onclick="if(typeof applyFertilizerType==='function') applyFertilizerType('tsp')">🟢 টিএসপি</button>
        <button class="btn-3d red" style="padding:6px 12px;font-size:0.82rem;" onclick="if(typeof applyFertilizerType==='function') applyFertilizerType('mop')">🔴 এমওপি</button>
        <button class="btn-3d orange" style="padding:6px 12px;font-size:0.82rem;" onclick="if(typeof applyFertilizerType==='function') applyFertilizerType('gypsum')">🟡 জিপসাম</button>
        <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#92400e,#78350f);" onclick="if(typeof applyFertilizerType==='function') applyFertilizerType('organic')">🟤 জৈব সার</button>
      </div>
      <canvas id="fert-3d-canvas" class="mini-3d-stage"></canvas>

      <div class="feat-form">
        <div class="field-box">
          <label for="fertCrop">ফসল নির্বাচন</label>
          <select id="fertCrop" class="feat-select">
            <option value="ধান">ধান (বোরো/আমন)</option>
            <option value="আলু">আলু</option>
            <option value="ভুট্টা">ভুট্টা</option>
            <option value="গম">গম</option>
            <option value="সরিষা">সরিষা</option>
            <option value="পেঁয়াজ">পেঁয়াজ</option>
            <option value="টমেটো">টমেটো</option>
            <option value="সবজি">সবজি</option>
          </select>
        </div>
        <div class="field-box">
          <label for="fertArea">জমির পরিমাণ</label>
          <input id="fertArea" class="feat-input" type="number" placeholder="যেমন: 1" value="1" step="0.5" />
        </div>
        <div class="field-box">
          <label for="fertUnit">জমির একক</label>
          <select id="fertUnit" class="feat-select">
            <option value="bigha" selected>বিঘা (৩৩ শতক)</option>
            <option value="decimal">শতক / ডিসিমেল</option>
            <option value="acre">একর (১০০ শতক)</option>
            <option value="katha">কাঠা (১.৬৫ শতক)</option>
            <option value="hectare">হেক্টর (২৪৭.১ শতক)</option>
          </select>
        </div>
        <div class="field-box">
          <label for="fertSoil">মাটির ধরন</label>
          <select id="fertSoil" class="feat-select">
            <option value="দোআঁশ" ${defaultSoil === 'দোআঁশ' ? 'selected' : ''}>দোআঁশ মাটি</option>
            <option value="বেলে দোআঁশ" ${defaultSoil === 'বেলে দোআঁশ' ? 'selected' : ''}>বেলে দোআঁশ</option>
            <option value="বেলে" ${defaultSoil === 'বেলে' ? 'selected' : ''}>বেলে মাটি</option>
            <option value="এঁটেল" ${defaultSoil === 'এঁটেল' ? 'selected' : ''}>এঁটেল মাটি</option>
            <option value="পলি" ${defaultSoil === 'পলি' ? 'selected' : ''}>পলি মাটি</option>
          </select>
        </div>
        <div class="field-box">
          <label for="fertStage">ফসলের বয়স / ধাপ</label>
          <select id="fertStage" class="feat-select">
            <option value="জমি তৈরি ও রোপণ">জমি তৈরি ও রোপণ</option>
            <option value="কুশি/বাড়ন্ত অবস্থা (১৫-৩০ দিন)">বাড়ন্ত অবস্থা (১৫-৩০ দিন)</option>
            <option value="ফুল/শীষ আসার সময় (৪০-৫৫ দিন)">ফুল/শীষ আসা (৪০-৫৫ দিন)</option>
            <option value="ফল বা দানা বাঁধার সময়">ফল/দানা বাঁধা</option>
          </select>
        </div>
        <div class="field-box">
          <label for="fertSymptoms">পোকা বা রোগের লক্ষণ (ঐচ্ছিক)</label>
          <input id="fertSymptoms" class="feat-input" placeholder="যেমন: মাজরা পোকা / পাতায় দাগ" />
        </div>
        <button class="btn-3d" onclick="calcFertilizerNow()">🧮 সার হিসাব</button>
        <button class="btn-3d" style="background:linear-gradient(135deg,#2563eb,#7c3aed);" onclick="askFertilizerAI()">🤖 AI সার ও কীটনাশক ব্যবস্থাপত্র</button>
      </div>

      <div id="fertBighaCard"></div>
      <div id="fertAIResultBox" class="ai-insight-box" style="display:none;margin-bottom:12px;"></div>
      <div id="fertResult"></div>
    `);
    if (typeof render3DFertilizerScene === 'function') render3DFertilizerScene('fert-3d-canvas');
    if (typeof updateFertilizerCardUI === 'function') updateFertilizerCardUI('urea');
    if (typeof calcFertilizerNow === 'function') calcFertilizerNow();
  };

  global.askFertilizerAI = async function () {
    const box = document.getElementById('fertAIResultBox');
    if (!box) return;
    const crop = document.getElementById('fertCrop')?.value || 'ধান';
    const area = parseFloat(document.getElementById('fertArea')?.value) || 1;
    const unit = document.getElementById('fertUnit')?.value || 'bigha';
    const soil_type = document.getElementById('fertSoil')?.value || 'দোআঁশ';
    const crop_stage = document.getElementById('fertStage')?.value || 'জমি তৈরি ও রোপণ';
    const symptoms = document.getElementById('fertSymptoms')?.value.trim() || '';

    box.style.display = 'block';
    box.innerHTML = '🤖 AI কৃষিবিদ আপনার জমির মাপ, ফসলের ধাপ ও লক্ষণ অনুযায়ী সার + কীটনাশকের বিস্তারিত ডোজ তৈরি করছে...';
    try {
      const r = await fetch('/api/fertilizer/ai-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop, area, unit, soil_type, crop_stage, symptoms })
      });
      const res = await r.json();
      if (!res.success) {
        box.innerHTML = `<span style="color:#f87171;">⚠️ ${esc(res.error)}</span>`;
        return;
      }
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <b style="color:#fde047;">🧪 ${esc(crop)} (${res.calculation?.area_bigha || area} বিঘা) — সম্পূর্ণ সার ও কীটনাশক নির্দেশিকা:</b>
          <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla(document.getElementById('fertAIText').innerText)">🔊 শুনুন</button>
        </div>
        <div id="fertAIText" style="white-space:pre-wrap;line-height:1.7;">${esc(res.analysis)}</div>
      `;
    } catch (e) {
      box.innerHTML = `<span style="color:#f87171;">❌ ত্রুটি: ${esc(e.message)}</span>`;
    }
  };

  // =======================================================================
  // 5. MACHINERY RENTAL: Area Providers, Price Comparison & Direct Booking
  // =======================================================================
  global.loadMachineryFeature = async function (divisionFilter = '', machineFilter = '') {
    const qDiv = divisionFilter || document.getElementById('division')?.value || '';
    const url = `/api/machinery?division=${encodeURIComponent(qDiv)}&machine=${encodeURIComponent(machineFilter)}`;
    const r = await fetch(url);
    const data = await r.json();
    global.renderMachineryModal(data, machineFilter || null, false, qDiv);
  };

  global.selectProviderForBooking = function (providerName, machineName, districtName) {
    const mSel = document.getElementById('mMachine');
    const pInp = document.getElementById('mProvider');
    const lInp = document.getElementById('mLoc');
    if (mSel && machineName) mSel.value = machineName;
    if (pInp) pInp.value = providerName;
    if (lInp && districtName) lInp.value = districtName;
    if (typeof updateMachineryQuotePreview === 'function') updateMachineryQuotePreview();
    if (typeof switchShowroomMachine === 'function' && machineName) switchShowroomMachine(machineName);
    document.getElementById('mRenter')?.focus();
  };

  global.renderMachineryModal = function (data, selectedMachine = null, triggerSuccess = false, activeDiv = '') {
    const machines = data.machines || {};
    const providers = data.providers || [];
    const rentals = data.rentals || [];
    window._machineryCatalog = machines;
    const machineKeys = Object.keys(machines);
    const activeMachine = selectedMachine || machineKeys[0] || 'ট্রাক্টর';
    const opts = machineKeys.map((m) => `<option value="${m}" ${m === activeMachine ? 'selected' : ''}>${m} (৳${machines[m].daily_rate}/দিন • সপ্তাহ ৳${machines[m].weekly_rate || '-'})</option>`).join('');

    const providerCards = providers.map((p) => `
      <div class="provider-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div>
            <b style="color:#4ade80;">🚜 ${esc(p.provider)}</b>
            <div style="font-size:0.8rem;color:#cbd5e1;">যন্ত্র: <b>${esc(p.machine)}</b> • 📍 ${esc(p.area)}, ${esc(p.district)} (${esc(p.distance)})</div>
          </div>
          <span class="ai-conf-pill">⭐ ${p.rating}</span>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.82rem;color:#fde047;margin:8px 0;">
          <span>দৈনিক: ৳${formatMoney(p.daily_rate)}</span>
          <span>বিঘা প্রতি: ৳${formatMoney(p.bigha_rate)}</span>
          <span>৭ দিন প্যাকেজ: ৳${formatMoney(p.weekly_rate)}</span>
          <span style="color:#93c5fd;">📞 ${esc(p.phone)}</span>
        </div>
        <button class="btn-3d" style="padding:5px 12px;font-size:0.8rem;" onclick="selectProviderForBooking('${esc(p.provider).replace(/'/g, '')}', '${esc(p.machine).replace(/'/g, '')}', '${esc(p.district).replace(/'/g, '')}')">📦 এই প্রোভাইডার থেকে বুক করুন</button>
      </div>
    `).join('');

    const rows = rentals.map((r) => `
      <tr>
        <td><b>${esc(r.machine)}</b><div style="font-size:0.75rem;color:#93c5fd;">${esc(r.provider || 'স্থানীয় সেবা')}</div></td>
        <td>${esc(r.renter)} (${esc(r.location)})</td>
        <td>${r.days} দিন</td>
        <td>৳${formatMoney(r.total_cost)}${r.discount_saved ? ` <span style="color:#4ade80;font-size:0.75rem;">(সাশ্রয় ৳${r.discount_saved})</span>` : ''}</td>
        <td>${esc(r.date)}</td>
      </tr>
    `).join('') || '<tr><td colspan="5">কোনো ভাড়া রেকর্ড নেই</td></tr>';

    openModal('🚜 এলাকার যন্ত্রপাতি ভাড়া ও মূল্য তুলনা', `
      <canvas id="machinery-3d-canvas" class="mini-3d-stage"></canvas>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <b style="color:#fde047;">📍 আপনার এলাকা ও আশেপাশের যন্ত্রপাতি প্রদানকারী:</b>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <select id="machDivFilter" class="feat-select" style="max-width:155px;" onchange="loadMachineryFeature(this.value, document.getElementById('machTypeFilter').value)">
            <option value="">সব বিভাগ</option>
            ${['ঢাকা', 'রাজশাহী', 'রংপুর', 'চট্টগ্রাম', 'খুলনা', 'সিলেট', 'বরিশাল', 'ময়মনসিংহ'].map((d) => `<option value="${d}" ${activeDiv === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
          <select id="machTypeFilter" class="feat-select" style="max-width:155px;" onchange="loadMachineryFeature(document.getElementById('machDivFilter').value, this.value)">
            <option value="">সব যন্ত্রপাতি</option>
            ${machineKeys.map((m) => `<option value="${m}" ${selectedMachine === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="provider-grid">${providerCards}</div>

      <div id="machQuoteBox" style="font-size:0.86rem;color:#fde047;margin:10px 0;"></div>
      <div class="feat-form">
        <div class="field-box"><label for="mMachine">যন্ত্রপাতি নির্বাচন</label><select id="mMachine" class="feat-select" onchange="if(typeof updateMachineryQuotePreview==='function') updateMachineryQuotePreview(); if(typeof switchShowroomMachine==='function') switchShowroomMachine(this.value)">${opts}</select></div>
        <div class="field-box"><label for="mProvider">সার্ভিস প্রোভাইডার</label><input id="mProvider" class="feat-input" placeholder="প্রোভাইডারের নাম" value="${esc(providers[0]?.provider || '')}" /></div>
        <div class="field-box"><label for="mDays">ভাড়ার সময় (দিন)</label><input id="mDays" class="feat-input" type="number" min="1" placeholder="কত দিন" value="1" oninput="if(typeof updateMachineryQuotePreview==='function') updateMachineryQuotePreview()" /></div>
        <div class="field-box"><label for="mRenter">ভাড়াগ্রহীতার নাম</label><input id="mRenter" class="feat-input" placeholder="আপনার নাম লিখুন" /></div>
        <div class="field-box"><label for="mContact">মোবাইল নম্বর</label><input id="mContact" class="feat-input" placeholder="০১৭XX-XXXXXX" /></div>
        <div class="field-box"><label for="mLoc">এলাকা / গ্রাম</label><input id="mLoc" class="feat-input" placeholder="আপনার এলাকা" value="${esc(activeDiv || 'ঢাকা')}" /></div>
        <button class="btn-3d" onclick="saveMachineryRental()">+ বুকিং কনফার্ম করুন</button>
      </div>
      <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>যন্ত্রপাতি ও প্রোভাইডার</th><th>গ্রাহক ও এলাকা</th><th>সময়</th><th>মোট খরচ</th><th>তারিখ</th></tr></thead><tbody>${rows}</tbody></table></div>
    `);

    if (typeof updateMachineryQuotePreview === 'function') updateMachineryQuotePreview();
    if (typeof render3DMachineryShowroom === 'function') render3DMachineryShowroom('machinery-3d-canvas', activeMachine, triggerSuccess);
  };

  global.saveMachineryRental = async function () {
    const machine = document.getElementById('mMachine')?.value;
    const provider = document.getElementById('mProvider')?.value.trim() || '';
    const days = parseInt(document.getElementById('mDays')?.value, 10) || 1;
    const renter = document.getElementById('mRenter')?.value.trim();
    const contact = document.getElementById('mContact')?.value.trim();
    const location = document.getElementById('mLoc')?.value.trim();
    if (!renter || !contact) return alert('নাম ও মোবাইল নম্বর দিন');
    const resp = await fetch('/api/machinery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ machine, days, renter, contact, location, provider })
    });
    const data = await resp.json();
    global.renderMachineryModal(data, machine, true);
  };

  // =======================================================================
  // 6. SEEDS DIRECTORY: New Varieties, Profitability Comparison & Gemini AI
  // =======================================================================
  global.loadSeedsFeature = async function (query = '') {
    const data = await callBackend('get_seeds_directory', '/api/seeds/search', [query, 'all'], { query, search_by: 'all' });
    const stores = data.stores || [];
    const varieties = data.varieties || [];
    const firstSeed = stores[0]?.products?.[0] || 'ব্রি ধান-১০২';

    const varCards = varieties.map((v) => `
      <div class="variety-card" onclick="if(typeof triggerSeedGermination==='function') triggerSeedGermination('${esc(v.name).replace(/'/g, '')}')">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <b style="color:#4ade80;">🌱 ${esc(v.name)}</b>
          ${v.is_new ? '<span class="new-var-badge">🌟 নতুন জাত</span>' : ''}
        </div>
        <div style="font-size:0.79rem;color:#fde047;margin:4px 0;">মৌসুম: ${esc(v.season)} • জীবনকাল: ${esc(v.duration)} • ফলন: ${esc(v.yield_bigha)}</div>
        <div style="font-size:0.81rem;color:#e2e8f0;line-height:1.45;">${esc(v.highlight)}</div>
        <div style="margin-top:6px;font-weight:700;color:#38bdf8;font-size:0.84rem;">💰 আনুমানিক নিট লাভ: ৳${formatMoney(v.profit_bigha)} / বিঘা</div>
      </div>
    `).join('');

    const rows = stores.map((s) => {
      const seedLabel = s.products?.[0] || s.name;
      return `<tr style="cursor:pointer;" onclick="if(typeof triggerSeedGermination==='function') triggerSeedGermination('${esc(seedLabel).replace(/'/g, '')}')"><td><b>${esc(s.name)}</b> <span style="font-size:0.75rem;color:#fde047;">⭐${s.rating || 4.5}</span></td><td>${esc(s.type)}</td><td>${esc((s.products || []).join(', '))}</td><td>${esc(s.division)}, ${esc(s.district || s.location)}</td><td>📞 ${esc(s.phone)}</td></tr>`;
    }).join('') || '<tr><td colspan="5">কোনো দোকান পাওয়া যায়নি</td></tr>';

    openModal('🌾 বীজ ডিরেক্টরি, নতুন উচ্চফলনশীল জাত ও লাভ বিশ্লেষণ', `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
        <span style="font-size:0.84rem;color:#86efac;">💡 জাত বা দোকানে ক্লিক করে অঙ্কুরোদগম দেখুন</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;background:linear-gradient(135deg,#2563eb,#7c3aed);" onclick="recommendSeedsAI()">🤖 আজ কোন জাত চাষে বেশি লাভ?</button>
          <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;" onclick="if(typeof triggerSeedGermination==='function') triggerSeedGermination()">🌱 অঙ্কুরোদগম</button>
        </div>
      </div>
      <canvas id="seed-3d-canvas" class="mini-3d-stage"></canvas>

      <div id="seedAIRecommendBox" class="ai-insight-box" style="display:none;margin-bottom:10px;"></div>

      <div class="feat-form">
        <div class="field-box">
          <label for="seedSearchQ">বীজের জাত, ফসল বা জেলা খুঁজুন</label>
          <input id="seedSearchQ" class="feat-input" placeholder="যেমন: ধান, আলু, ভুট্টা, বগুড়া..." value="${esc(query)}" onkeydown="if(event.key==='Enter') loadSeedsFeature(this.value)" />
        </div>
        <button class="btn-3d" onclick="loadSeedsFeature(document.getElementById('seedSearchQ').value)">🔍 খুঁজুন</button>
      </div>

      <div style="font-weight:700;color:#fde047;margin:6px 0 8px;">🌟 নতুন ও সর্বোচ্চ লাভজনক বীজের জাতসমূহ (বিঘা প্রতি লাভ অনুযায়ী):</div>
      <div class="variety-grid">${varCards}</div>

      <div style="font-weight:700;color:#86efac;margin:12px 0 6px;">🏪 অনুমোদিত BADC ডিলার ও বীজের দোকান:</div>
      <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>দোকান</th><th>ধরন</th><th>উপলব্ধ বীজ ও পণ্য</th><th>অবস্থান</th><th>যোগাযোগ</th></tr></thead><tbody>${rows}</tbody></table></div>
    `);

    if (typeof render3DSeedBioDome === 'function') render3DSeedBioDome('seed-3d-canvas', firstSeed);
  };

  global.recommendSeedsAI = async function () {
    const box = document.getElementById('seedAIRecommendBox');
    if (!box) return;
    box.style.display = 'block';
    box.innerHTML = '🤖 AI কৃষিবিদ বর্তমান মৌসুম, মাটি ও বাজারদর মিলিয়ে সর্বোচ্চ লাভজনক বীজের জাত বাছাই করছে...';
    const season = document.getElementById('season')?.value || 'রবি';
    const soil = document.getElementById('soil')?.value || 'দোআঁশ';
    const division = document.getElementById('division')?.value || 'ঢাকা';
    try {
      const r = await fetch('/api/seeds/ai-recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ season, soil, division, goal: 'সর্বোচ্চ মুনাফা ও রোগ প্রতিরোধ' })
      });
      const res = await r.json();
      if (!res.success) {
        box.innerHTML = `<span style="color:#f87171;">⚠️ ${esc(res.error)}</span>`;
        return;
      }
      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <b style="color:#4ade80;">✨ AI কৃষিবিদের লাভজনক জাতের সুপারিশ (${esc(division)} • ${esc(season)}):</b>
          <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla(document.getElementById('seedAIText').innerText)">🔊 শুনুন</button>
        </div>
        <div id="seedAIText" style="white-space:pre-wrap;line-height:1.7;">${esc(res.analysis)}</div>
      `;
    } catch (e) {
      box.innerHTML = `<span style="color:#f87171;">❌ ত্রুটি: ${esc(e.message)}</span>`;
    }
  };
})(window);
