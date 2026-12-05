// =========================================================================
// Smart Farming Bangladesh - Gemini 3.5 Flash-Lite AI Agricultural Advisor UI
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
            <b style="color:#4ade80;">🤖 Gemini কৃষিবিদ (${m.model || 'gemini-3.5-flash-lite'})</b>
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
    let st = { configured: false, masked: '', model: 'gemini-3.5-flash-lite' };
    try {
      const r = await fetch('/api/gemini/status');
      st = await r.json();
    } catch (_) {}

    const ctx = getSelectedFarmContext();
    const ctxSummary = [ctx.division, ctx.district, ctx.soil, ctx.season].filter(Boolean).join(' • ') || 'সমগ্র বাংলাদেশ';

    openModal('🤖 Gemini AI কৃষি বিশেষজ্ঞ (দ্রুত Flash-Lite)', `
      <div class="gem-key-bar">
        <div>
          <span style="font-weight:700;color:${st.configured ? '#4ade80' : '#fde047'};">
            ${st.configured ? '✅ Gemini AI সার্ভার সক্রিয় (.env থেকে নিরাপদভাবে যুক্ত)' : '⚙️ সার্ভারের .env ফাইলে GEMINI_API_KEY যুক্ত করুন'}
          </span>
          <div style="font-size:0.78rem;color:#94a3b8;">প্রেক্ষাপট: ${ctxSummary} • API Key সম্পূর্ণ নিরাপদ ও সার্ভার-সাইডে সংরক্ষিত</div>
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

  global.sendGeminiQuestion = async function (overrideText = '') {
    const inp = document.getElementById('gemQuestionInput');
    const question = (overrideText || inp?.value || '').trim();
    if (!question) return;
    if (inp && !overrideText) inp.value = '';

    const historySlice = chatMessages.slice(-4).map(m => ({ role: m.role, text: m.text }));
    chatMessages.push({ role: 'user', text: question });
    const botIdx = chatMessages.length;
    chatMessages.push({ role: 'bot', text: '⏳ উত্তর আসছে...', model: 'gemini-3.5-flash-lite' });
    renderChatBubbles();

    try {
      const resp = await fetch('/api/gemini/ask-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          context: getSelectedFarmContext(),
          history: historySlice,
          previous_interaction_id: lastInteractionId
        })
      });
      if (!resp.body) throw new Error('Streaming unavailable');

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let accText = '';
      const msgEl = document.getElementById(`gemMsg${botIdx}`);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const ln of lines) {
          if (!ln.trim()) continue;
          try {
            const obj = JSON.parse(ln);
            if (obj.error) {
              accText = `⚠️ ${obj.error}`;
            } else if (obj.delta) {
              accText += obj.delta;
            } else if (obj.done && obj.interaction_id) {
              lastInteractionId = obj.interaction_id;
            }
            chatMessages[botIdx].text = accText || '⏳ ...';
            if (msgEl) {
              msgEl.textContent = chatMessages[botIdx].text;
              const box = document.getElementById('geminiChatLog');
              if (box) box.scrollTop = box.scrollHeight;
            }
          } catch (_) {}
        }
      }
      if (!accText) chatMessages[botIdx].text = 'উত্তর পাওয়া যায়নি।';
      renderChatBubbles();
    } catch (err) {
      chatMessages[botIdx].text = `❌ সার্ভার ত্রুটি: ${err.message}`;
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
