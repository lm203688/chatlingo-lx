/* ChatLingo business module: language role-play conversation practice.
   Flow: pick language + CEFR level + scenario → Gemini BYOK partner reply with correction hints and
   vocab cards → sink new phrases into a personal phrase book → spaced-repetition review (Leitner).
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   ctx.db / ctx.gemini / ctx.settings / ctx.limit are attached by earlier factory modules.
   Manual-entry and AI limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'phrases',
  title: 'Practice',
  order: 70,
  async init(ctx) {
    const api = makePhrases(ctx.config, ctx);
    ctx.phrases = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makePhrases(config, ctx) {
  const cfg = config || {};
  const manualLimit = makeLimit({ prefix: cfg.limitPrefix || 'chatlingo_manual_', max: cfg.manualMax || 20 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'chatlingo_ai_', max: 20 });
  let editingId = null;

  const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Japanese'];
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const SCENARIOS = ['Travel', 'Dining', 'Job interview', 'Shopping', 'Business'];

  const DIALOG_PROMPT = 'You are a language partner. Role-play a natural conversation scene at the learner\'s CEFR level. Given the learner\'s line, respond with JSON only: {"assistantReply":"...","corrections":["..."],"vocab":[{"word":"...","meaning":"..."}],"newPhrase":"...","newPhraseMeaning":"..."}. Keep the reply short and at the learner\'s level. JSON only.';
  const MOCK_REPLY = { assistantReply: 'Hello! Nice to meet you. Are you traveling somewhere this week?', corrections: ['Try: "I am visiting Paris next week."'], vocab: [{ word: 'journey', meaning: 'an act of traveling from one place to another' }], newPhrase: 'Nice to meet you', newPhraseMeaning: 'A polite greeting when meeting someone for the first time' };

  const INTERVALS = [0, 1, 3, 7, 15, 30];
  const RATINGS = ['Again', 'Hard', 'Good', 'Easy'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function nowIso() { return new Date().toISOString(); }
  function today() { return new Date().toISOString().slice(0, 10); }

  function newSrs() { return { level: 0, due: today(), lapses: 0, reps: 0 }; }
  function gradeSrs(card, rating) {
    const l = card.level || 0;
    let level;
    if (rating === 0) { level = 0; card.lapses = (card.lapses || 0) + 1; }
    else if (rating === 1) level = Math.max(0, l - 1);
    else if (rating === 2) level = Math.min(5, l + 1);
    else level = Math.min(5, l + 2);
    const due = new Date(); due.setDate(due.getDate() + (INTERVALS[level] || 0));
    return { level, due: due.toISOString().slice(0, 10), reps: (card.reps || 0) + 1 };
  }
  function isDue(card) { return new Date(card.due).getTime() <= Date.now(); }

  async function list() {
    const rows = await ctx.db.getAll('phrases');
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function add(rec) {
    if (!ctx.pro.isPro() && !manualLimit.canUse()) {
      return { ok: false, error: 'Manual-entry limit reached for this month (up to ' + manualLimit.max + '). Pro removes the limit.' };
    }
    rec = Object.assign({ source: 'manual', srs: newSrs() }, rec);
    rec.due = rec.srs.due;
    const id = await ctx.db.add('phrases', rec);
    manualLimit.recordUsage();
    return { ok: true, id };
  }

  async function update(id, changes) { changes.updatedAt = nowIso(); return ctx.db.update('phrases', id, changes); }
  async function remove(id) { return ctx.db.remove('phrases', id); }

  async function saveSession(rec) {
    return ctx.db.add('sessions', Object.assign({ createdAt: nowIso() }, rec));
  }

  async function chat(line, opts) {
    opts = opts || {};
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI conversation limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    const lang = opts.language || 'English';
    const level = opts.level || 'B1';
    const scenario = opts.scenario || 'Travel';
    if (opts.mock) { aiLimit.recordUsage(); return { ok: true, data: MOCK_REPLY }; }
    const key = (ctx.settings && ctx.settings.getKey()) || '';
    const input = DIALOG_PROMPT + '\n\nLanguage: ' + lang + ' (' + level + ')\nScene: ' + scenario + '\nLearner line: ' + line;
    const r = await ctx.gemini.extract(input, { apiKey: key, provider: 'gemini' });
    if (!r.ok) return r;
    if (!r.data || !r.data.assistantReply) return { ok: false, error: 'Partner did not return a reply. Try again.' };
    aiLimit.recordUsage();
    return { ok: true, data: r.data };
  }

  async function testKey() {
    return (ctx.settings && ctx.settings.getKey())
      ? ctx.gemini.testConnection(ctx.settings.getKey())
      : { ok: false, message: 'No key. Add your Gemini key in Settings.' };
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>Language conversation practice</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($19)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Role-play a conversation</h3>' +
        '<div class="grid2">' +
          '<label><span>Language</span><select data-x="language">' + LANGUAGES.map((l) => '<option value="' + l + '">' + l + '</option>').join('') + '</select></label>' +
          '<label><span>CEFR level</span><select data-x="level">' + LEVELS.map((l) => '<option value="' + l + '">' + l + '</option>').join('') + '</select></label>' +
        '</div>' +
        '<label><span>Scenario</span><select data-x="scenario">' + SCENARIOS.map((s) => '<option value="' + s + '">' + s + '</option>').join('') + '</select></label>' +
        '<div class="chat" data-x="chat"></div>' +
        '<div class="row"><input data-x="line" placeholder="Type your line in the target language..." />' +
        '<button class="primary" data-x="send">Send</button>' +
        '<button class="ghost" data-x="test">Test key</button>' +
        '<label class="inline"><input data-x="mock" type="checkbox" /> Mock</label></div>' +
        '<p class="muted small" data-x="status">Bring your own key (Settings). Requests go directly to Gemini; we are not in the middle.</p>' +
        '<div class="panel" data-x="vocab" hidden><h4>Vocab cards</h4><div data-x="vocabList"></div></div>' +
        '<p class="muted small" data-x="phraseNote"></p>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3 data-x="formTitle">Add phrase manually</h3>' +
        '<div class="grid2">' +
          '<label><span>Language</span><input data-x="pLanguage" placeholder="Spanish" /></label>' +
          '<label><span>Level</span><input data-x="pLevel" placeholder="B1" /></label>' +
        '</div>' +
        '<label><span>Phrase</span><input data-x="pPhrase" placeholder="¿Dónde está la estación?" /></label>' +
        '<label><span>Meaning</span><input data-x="pMeaning" placeholder="Where is the station?" /></label>' +
        '<div class="row"><button class="primary" data-x="save">Save phrase</button>' +
        '<button class="ghost" data-x="cancel" hidden>Cancel edit</button></div>' +
        '<p class="muted small" data-x="formNote"></p>' +
      '</div>' +
      '<div class="panel narrow add-form" data-x="reviewBox" hidden>' +
        '<h3>Review phrase</h3>' +
        '<p class="muted small" data-x="reviewPhrase"></p>' +
        '<p class="muted small" data-x="reviewMeaning"></p>' +
        '<label><span>How well did you remember it?</span><select data-x="rating"><option value="0">Again — needs work</option><option value="1">Hard</option><option value="2">Good</option><option value="3">Easy</option></select></label>' +
        '<div class="row"><button class="primary" data-x="saveReview">Save & schedule</button>' +
        '<button class="ghost" data-x="closeReview">Close</button></div>' +
      '</div>' +
      '<div class="panel narrow">' +
        '<h3>Phrase book <span class="muted small">(due today shown first)</span></h3>' +
        '<div data-x="list"></div>' +
      '</div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());
    const renderLimits = () => {
      q('limits').textContent = 'Free limits this month — manual: ' + manualLimit.remaining() + '/' + manualLimit.max +
        ' · AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
    };
    const clearForm = () => {
      q('pLanguage').value = ''; q('pLevel').value = ''; q('pPhrase').value = ''; q('pMeaning').value = '';
      q('formTitle').textContent = 'Add phrase manually'; q('cancel').hidden = true; q('formNote').textContent = ''; editingId = null;
    };
    const fillForm = (r) => {
      q('pLanguage').value = r.language || ''; q('pLevel').value = r.level || ''; q('pPhrase').value = r.phrase || ''; q('pMeaning').value = r.meaning || '';
    };
    const save = async () => {
      const rec = { language: q('pLanguage').value.trim(), level: q('pLevel').value.trim(), phrase: q('pPhrase').value.trim(), meaning: q('pMeaning').value.trim() };
      if (!rec.phrase) { q('formNote').textContent = 'Enter a phrase.'; return; }
      if (editingId != null) { await update(editingId, rec); q('formNote').textContent = 'Updated.'; }
      else {
        const r = await add(rec);
        if (!r.ok) { q('formNote').textContent = r.error; return; }
        q('formNote').textContent = 'Saved.';
      }
      clearForm(); renderLimits(); renderList();
    };
    const appendChat = (who, text) => {
      const box = q('chat');
      const div = document.createElement('div');
      div.className = 'chat-line';
      div.innerHTML = '<strong>' + who + ':</strong> <span>' + esc(text) + '</span>';
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
    };
    let reviewId = null;
    const closeReview = () => { q('reviewBox').hidden = true; reviewId = null; };
    const renderList = async () => {
      const rows = await list();
      const due = rows.filter(isDue);
      const rest = rows.filter((r) => !isDue(r));
      const ordered = due.concat(rest);
      const box = q('list');
      if (!rows.length) { box.innerHTML = '<p class="empty">No phrases yet. Practice a conversation or add one manually.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th>Language</th><th>Phrase</th><th>Next review</th><th></th></tr></thead><tbody>' +
        ordered.map((r) => '<tr><td>' + esc(r.language || '—') + '</td><td>' + esc(String(r.phrase || '').slice(0, 50)) + '</td><td>' + esc(r.due || '') + '</td>' +
          '<td><button class="btn-inline" data-review="' + r.id + '">Review</button>' +
          '<button class="btn-inline" data-edit="' + r.id + '">Edit</button>' +
          '<button class="btn-inline danger" data-del="' + r.id + '">Delete</button></td></tr>').join('') +
        '</tbody></table></div>';
      box.querySelectorAll('[data-review]').forEach((b) => b.addEventListener('click', async () => {
        const r = await ctx.db.get('phrases', Number(b.dataset.review));
        if (!r) return;
        reviewId = Number(b.dataset.review);
        q('reviewPhrase').textContent = (r.phrase || '') + (r.language ? ' (' + r.language + ')' : '');
        q('reviewMeaning').textContent = r.meaning || '';
        q('reviewBox').hidden = false;
        el.scrollIntoView({ behavior: 'smooth' });
      }));
      box.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', async () => {
        const r = await ctx.db.get('phrases', Number(b.dataset.edit));
        if (!r) return;
        editingId = Number(b.dataset.edit); fillForm(r);
        q('formTitle').textContent = 'Edit phrase #' + r.id; q('cancel').hidden = false;
        el.scrollIntoView({ behavior: 'smooth' });
      }));
      box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Delete this phrase?')) return;
        await remove(Number(b.dataset.del)); renderList();
      }));
    };

    q('send').addEventListener('click', async () => {
      const line = q('line').value.trim();
      if (!line) { q('status').textContent = 'Type a line first.'; return; }
      const mock = q('mock').checked;
      const opts = { language: q('language').value, level: q('level').value, scenario: q('scenario').value, mock };
      q('status').textContent = mock ? 'Replying (mock)...' : 'Replying…';
      const r = await chat(line, opts);
      if (!r.ok) { q('status').textContent = r.error; return; }
      const d = r.data;
      appendChat('You', line);
      appendChat('Partner', d.assistantReply || '');
      if (d.corrections && d.corrections.length) { appendChat('Correction', d.corrections.join(' ')); }
      q('status').textContent = 'Replied. New phrases added to the phrase book below.';
      const vocab = d.vocab || [];
      if (vocab.length) {
        q('vocab').hidden = false;
        q('vocabList').innerHTML = vocab.map((v) => '<p class="small"><strong>' + esc(v.word) + '</strong> — ' + esc(v.meaning) + '</p>').join('');
      } else { q('vocab').hidden = true; }
      if (d.newPhrase) {
        const rec = { language: q('language').value, level: q('level').value, scenario: q('scenario').value, phrase: d.newPhrase, meaning: d.newPhraseMeaning || '', source: 'ai', srs: { level: 0, due: today(), lapses: 0, reps: 0 }, due: today(), createdAt: nowIso() };
        await ctx.db.add('phrases', rec);
        q('phraseNote').textContent = 'Saved phrase: "' + d.newPhrase + '".';
      } else { q('phraseNote').textContent = ''; }
      await saveSession({ language: q('language').value, level: q('level').value, scenario: q('scenario').value, line, reply: d.assistantReply || '' });
      q('line').value = '';
      renderLimits(); renderList();
    });
    q('test').addEventListener('click', async () => {
      q('status').textContent = 'Testing…';
      const r = await testKey();
      q('status').textContent = r.message;
    });
    q('save').addEventListener('click', save);
    q('cancel').addEventListener('click', () => { clearForm(); });
    q('closeReview').addEventListener('click', closeReview);
    q('saveReview').addEventListener('click', async () => {
      const rec = await ctx.db.get('phrases', reviewId);
      if (!rec) return;
      const srs = gradeSrs(rec.srs || newSrs(), Number(q('rating').value));
      await update(reviewId, { srs, due: srs.due });
      closeReview(); renderLimits(); renderList();
    });
    renderLimits();
    renderList();
  }

  return { list, add, update, remove, chat, saveSession, testKey, render, srs: { gradeSrs, isDue, newSrs } };
}
