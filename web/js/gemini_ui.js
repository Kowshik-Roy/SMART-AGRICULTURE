// =========================================================================
// Smart Farming Bangladesh - Gemini 3.8 Flash AI Agricultural Advisor UI
// Connects Crop Planning, Soil/Season Context, Multi-turn Chat & Leaf Vision
// =========================================================================
(function (global) {
  let lastInteractionId = null;
  let chatMessages = [];

  function getSelectedFarmContext() {
    return {
      division: document.getElementById('division')?.value || '',
      district: document.getElementById('district')?.value || '',
      soil: document.getElementById('soil')?.value || '',
      season: document.getElementById('season')?.value || ''
    };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderChatBubbles() {
    const box = document.getElementById('geminiChatLog');
    if (!box) return;
    if (!chatMessages.length) {
      box.innerHTML = `<div style="color:#94a3b8;font-size:0.88rem;text-align:center;padding:18px;">🌱 নিচে আপনার যেকোনো কৃষি প্রশ্ন লিখুন বা দ্রুত প্রশ্নে ক্লিক করুন। নির্বাচিত বিভাগ, জেলা, মাটি ও মৌসুম স্বয়ংক্রিয়ভাবে যুক্ত হবে।</div>`;
      return;
    }
    box.innerHTML = chatMessages.map((m, idx) => {
      if (m.role === 'user') {
        return `<div class="gem-msg user"><b>👨‍🌾 আপনি:</b> ${escapeHtml(m.text)}</div>`;
      }
      const safeSpeech = escapeHtml(m.text).replace(/'/g, '');
      return `
        <div class="gem-msg bot">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <b style="color:#4ade80;">🤖 Gemini কৃষিবিদ (${m.model || 'gemini-3.8-flash'})</b>
            <button class="ctrl-pill" style="font-size:0.74rem;" onclick="if(window.speakBangla) speakBangla(document.getElementById('gemMsg${idx}').innerText)">🔊 শুনুন</button>
          </div>
          <div id="gemMsg${idx}" style="white-space:pre-wrap;line-height:1.65;">${escapeHtml(m.text)}</div>
        </div>
      `;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  global.openGeminiAdvisorModal = async function (prefillQuestion = '') {
    if (typeof openModal !== 'function') return;
    let st = { configured: false, masked: '', model: 'gemini-3.8-flash' };
    try {
      const r = await fetch('/api/gemini/status');
      st = await r.json();
    } catch (_) {}

    const ctx = getSelectedFarmContext();
    const ctxSummary = [ctx.division, ctx.district, ctx.soil, ctx.season].filter(Boolean).join(' • ') || 'সমগ্র বাংলাদেশ';

    openModal('🤖 Gemini AI কৃষি বিশেষজ্ঞ (Gemini 3.8 Flash)', `
      <div class="gem-key-bar">
        <div>
          <span style="font-weight:700;color:${st.configured ? '#4ade80' : '#fde047'};">
            ${st.configured ? `✅ API Key সংযুক্ত (${st.masked})` : '🔑 Gemini API Key এখনো সেট করা হয়নি'}
          </span>
          <div style="font-size:0.78rem;color:#94a3b8;">প্রেক্ষাপট: ${ctxSummary} • কী শুধুমাত্র আপনার লোকাল .env ফাইলে নিরাপদে সেভ হয়</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input id="gemKeyInput" type="password" class="feat-input" placeholder="AIza... (আপনার Gemini API Key)" style="width:230px;padding:7px 10px;font-size:0.84rem;" />
          <button class="btn-3d orange" style="padding:7px 12px;font-size:0.82rem;" onclick="saveGeminiKeyUI()">🔑 Key সেভ করুন</button>
        </div>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0;">
        <button class="ctrl-pill" onclick="sendGeminiQuestion('এই মাটি ও মৌসুমে কোন ফসল চাষ করলে বেশি লাভ হবে?')">🌾 সেরা ফসল নির্বাচন</button>
        <button class="ctrl-pill" onclick="sendGeminiQuestion('ধান ক্ষেতে বিঘাপ্রতি ইউরিয়া, টিএসপি ও এমওপি সার ও সেচের সময়সূচি বলুন')">🧪 সার ও সেচ রুটিন</button>
        <button class="ctrl-pill" onclick="sendGeminiQuestion('বোরো ধানের পাতা পোড়া ও মাজরা পোকা দমনের কার্যকর উপায় কী?')">🐛 রোগ ও পোকা প্রতিকার</button>
      </div>

      <div id="geminiChatLog" class="gem-chat-log"></div>

      <div class="feat-form" style="margin-top:10px;margin-bottom:0;grid-template-columns:1fr auto;">
        <input id="gemQuestionInput" class="feat-input" placeholder="আপনার কৃষি প্রশ্ন বাংলায় লিখুন..." value="${escapeHtml(prefillQuestion)}" onkeydown="if(event.key==='Enter') sendGeminiQuestion()" />
        <button class="btn-3d" onclick="sendGeminiQuestion()">✨ জিজ্ঞাসা করুন</button>
      </div>
    `);
    renderChatBubbles();
    if (prefillQuestion) {
      global.sendGeminiQuestion(prefillQuestion);
    }
  };

  global.saveGeminiKeyUI = async function () {
    const inp = document.getElementById('gemKeyInput');
    const apiKey = (inp?.value || '').trim();
    if (!apiKey) return alert('অনুগ্রহ করে আপনার Gemini API Key লিখুন।');
    const resp = await fetch('/api/gemini/key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey })
    });
    const data = await resp.json();
    if (!data.success) return alert(data.error || 'Key সেভ করা যায়নি।');
    if (typeof speakBangla === 'function') speakBangla('জেমিনি এপিআই কী সফলভাবে সেভ হয়েছে।');
    global.openGeminiAdvisorModal();
  };

  global.sendGeminiQuestion = async function (overrideText = '') {
    const inp = document.getElementById('gemQuestionInput');
    const question = (overrideText || inp?.value || '').trim();
    if (!question) return;
    if (inp && !overrideText) inp.value = '';

    chatMessages.push({ role: 'user', text: question });
    renderChatBubbles();

    const box = document.getElementById('geminiChatLog');
    if (box) {
      const waitDiv = document.createElement('div');
      waitDiv.id = 'gemThinkingRow';
      waitDiv.style.cssText = 'color:#fde047;font-size:0.86rem;padding:6px 10px;';
      waitDiv.textContent = '⏳ Gemini AI কৃষিবিদ উত্তর তৈরি করছেন...';
      box.appendChild(waitDiv);
      box.scrollTop = box.scrollHeight;
    }

    try {
      const resp = await fetch('/api/gemini/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          context: getSelectedFarmContext(),
          previous_interaction_id: lastInteractionId
        })
      });
      const data = await resp.json();
      document.getElementById('gemThinkingRow')?.remove();
      if (!data.success) {
        chatMessages.push({ role: 'bot', text: `⚠️ ${data.error || 'উত্তর পাওয়া যায়নি।'}`, model: 'gemini' });
      } else {
        lastInteractionId = data.interaction_id || lastInteractionId;
        chatMessages.push({ role: 'bot', text: data.answer, model: data.model });
      }
      renderChatBubbles();
    } catch (err) {
      document.getElementById('gemThinkingRow')?.remove();
      chatMessages.push({ role: 'bot', text: `❌ সার্ভার ত্রুটি: ${err.message}`, model: 'gemini' });
      renderChatBubbles();
    }
  };

  global.askGeminiFromPlanning = function () {
    const ctx = getSelectedFarmContext();
    const cropTxt = document.getElementById('cropSearchInput')?.value.trim();
    const q = cropTxt
      ? `${cropTxt} চাষের সম্পূর্ণ আধুনিক পদ্ধতি, বিঘাপ্রতি সার, সেচ ও সম্ভাব্য রোগ-বালাই প্রতিকার বাংলায় বলুন।`
      : `আমার নির্বাচিত এলাকা (${ctx.division || 'বাংলাদেশ'}, ${ctx.district || 'সব জেলা'}), মাটি (${ctx.soil || 'দোআঁশ'}) এবং মৌসুম (${ctx.season || 'বর্তমান'}) অনুযায়ী কোন কোন ফসল চাষ করা সবচেয়ে লাভজনক হবে?`;
    global.openGeminiAdvisorModal(q);
  };

  global.runGeminiLeafSecondOpinion = async function () {
    const input = document.getElementById('diseaseImgInput');
    const file = (typeof selectedDiseaseFile !== 'undefined' && selectedDiseaseFile) || (input && input.files && input.files[0]);
    if (!file) return alert('প্রথমে উপরের বক্সে একটি গাছ বা পাতার ছবি নির্বাচন করুন।');
    const resEl = document.getElementById('aiDiseaseResult');
    if (resEl) {
      resEl.innerHTML += `<div id="gemVisionWait" style="color:#fde047;margin-top:6px;">✨ Gemini ভিশন দিয়ে ছবি বিশ্লেষণ চলছে...</div>`;
    }
    try {
      const fd = new FormData();
      fd.append('file', file);
      const resp = await fetch('/api/gemini/vision', { method: 'POST', body: fd });
      const data = await resp.json();
      document.getElementById('gemVisionWait')?.remove();
      if (!data.success) {
        if (data.needs_key) {
          if (confirm(`${data.error}\nএখনই Gemini API Key সেট করতে চান?`)) {
            global.openGeminiAdvisorModal();
          }
          return;
        }
        if (resEl) resEl.innerHTML += `<div style="color:#f87171;margin-top:6px;">⚠️ ${escapeHtml(data.error)}</div>`;
        return;
      }
      if (resEl) {
        resEl.innerHTML += `
          <div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);">
            <div style="font-weight:700;color:#38bdf8;margin-bottom:3px;">✨ Gemini Vision বিশ্লেষণ (${data.model}):</div>
            <div style="white-space:pre-wrap;color:#e2e8f0;font-size:0.84rem;">${escapeHtml(data.analysis)}</div>
          </div>
        `;
      }
    } catch (err) {
      document.getElementById('gemVisionWait')?.remove();
      if (resEl) resEl.innerHTML += `<div style="color:#f87171;">❌ ত্রুটি: ${err.message}</div>`;
    }
  };
})(window);
