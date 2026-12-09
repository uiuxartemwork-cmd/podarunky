import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {
  getFirestore, doc, collection, onSnapshot, setDoc, addDoc, updateDoc, deleteDoc,
  runTransaction, serverTimestamp, deleteField
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import { firebaseConfig, GEMINI_MODELS, GEMINI_TIMEOUT_MS } from './firebase-config.js?v=20';
import { QUESTIONS, STEPS, COLORS } from './questions.js?v=20';
import { avatar, AVATAR_KEYS, AVATAR_LABELS } from './avatars.js?v=20';
import { buildPrompt } from './prompt.js?v=20';

const LOG = '[podarunky]';
const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);

/* ───────────── Стан ───────────── */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
  sget(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch {} }
};

const S = {
  error: null,
  settings: undefined,          // undefined = ще вантажиться, null = не налаштовано
  profiles: {}, wishes: [],
  loaded: { settings: false, profiles: false, wishes: false },
  me: store.get('podarunky.me'),
  view: 'home', tab: 'family', personId: null,
  quiz: null, ideaOpen: false, editSummary: false,
  generating: {}, confirmKey: null, clear: [], hints: new Set(),
  admin: store.sget('podarunky.admin') === '1', admDraft: null, admEditSum: null
};

const people = () => S.settings?.people || [];
const P = id => people().find(p => p.id === id);
const isAdminRoute = () => location.hash === '#admin';

/* ───────────── Хелпери ───────────── */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const joinUa = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' та ' + a[a.length - 1];
const low = a => a.map(x => x.toLowerCase());
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const g = (p, m, f) => (p && p.f ? f : m);
const uid = () => Math.random().toString(36).slice(2, 10);
const guessFemale = name => /[ая]$/i.test(name.trim());
// Підказки до полів (текст, що відкривається по кнопці «?»)
const HELP = {
  wTitle: 'Коротко назви річ, яку хочеш отримати. Наприклад: «теплий плед», «книга “Сильмариліон”», «навушники».',
  wLink: 'Якщо бачив цю річ в інтернет-магазині: відкрий її сторінку, скопіюй адресу з рядка вгорі браузера й встав сюди. Можна пропустити.',
  wNote: 'Усе, що допоможе не помилитися: колір, розмір, модель, де продається.',
  iTitle: 'Напиши, що ти подаруєш цій людині. Ідею бачать усі, крім неї самої. Можна вставити й посилання на товар. Після додавання її зможе застовбити будь-хто, і ти теж.',
  iNote: 'Деталі для себе й родини: колір, розмір, де продається.',
  qOwn: 'Немає потрібного варіанта? Напиши своє. Кілька речей можна через кому.',
  sumEdit: 'Це текст про тебе, який бачить родина. Виправ або допиши що завгодно й натисни «Зберегти».'
};
function hintBtn(id) {
  const open = S.hints.has(id);
  return `<button type="button" class="hint-btn ${open ? 'on' : ''}" data-a="hint" data-id="${id}" aria-expanded="${open}" aria-label="Підказка">?</button>`;
}
const hintText = (id, text) => S.hints.has(id) ? `<p class="hint-text">${esc(text)}</p>` : '';
// Підпис над полем + кнопка «?» з підказкою
function fieldLabel(forId, text, help, optional) {
  return `<div class="flabel-row"><label class="flabel" for="${forId}">${esc(text)}${optional ? ' <span class="opt">(необов’язково)</span>' : ''}</label>${help ? hintBtn(forId) : ''}</div>${help ? hintText(forId, help) : ''}`;
}
function wishForm() {
  return `<div class="field">${fieldLabel('wTitle', 'Що хочеш отримати', HELP.wTitle)}<input id="wTitle" placeholder="Наприклад, теплий плед" maxlength="500"></div>
  <div class="field">${fieldLabel('wLink', 'Посилання на товар', HELP.wLink, true)}<input id="wLink" placeholder="https://…" maxlength="400" inputmode="url"></div>
  <div class="field">${fieldLabel('wNote', 'Примітка', HELP.wNote, true)}<input id="wNote" placeholder="Колір, розмір, модель" maxlength="500"></div>
  <button class="btn green mt" data-a="addWish">＋ Додати бажання</button>`;
}

const ava = (p, cls = '') => `<span class="ava${cls}">${avatar(p.e) || esc(p.e)}</span>`;
// «Власна відповідь» зберігається поруч із питанням: <id>Own
const ownOf = (a, id) => String(a[id + 'Own'] || '').trim();
const picked = (a, id) => [...(Array.isArray(a[id]) ? a[id] : (a[id] ? [a[id]] : [])), ...(ownOf(a, id) ? [ownOf(a, id)] : [])];

function toast(t) {
  const el = document.getElementById('toast');
  el.textContent = t; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}
function daysToNY() { const n = new Date(); return Math.ceil((new Date(n.getFullYear() + 1, 0, 1) - n) / 864e5); }
function daysWord(n) { const a = n % 10, b = n % 100; if (a === 1 && b !== 11) return 'день'; if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'дні'; return 'днів'; }
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'посилання'; } };
// Текст із посиланнями: адреси стають короткими клікабельними посиланнями (лише домен), решта екранується
function linkify(raw) {
  const s = String(raw || ''), re = /(?:https?:\/\/|www\.)[^\s<>"']+/gi;
  let out = '', last = 0, m;
  while ((m = re.exec(s))) {
    let url = m[0], tail = '';
    const t = url.match(/[.,;:!?)\]]+$/); if (t) { tail = t[0]; url = url.slice(0, -tail.length); }
    const href = safeLink(url);
    out += esc(s.slice(last, m.index)) + (href ? `<a class="ilink" href="${esc(href)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(hostOf(href))}</a>` : esc(url)) + esc(tail);
    last = m.index + m[0].length;
  }
  return out + esc(s.slice(last));
}
function safeLink(u) { u = String(u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return /^https?:\/\/[^\s<>"']+$/i.test(u) ? u : ''; }
async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('podarunky:' + s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/* ───────────── Опис людини ───────────── */
function templateSummary(p, a) {
  const s = [];
  const L = id => joinUa(low(picked(a, id)));
  if (L('free')) s.push(`У вільний час ${p.name} обирає ${L('free')}.`);
  if (L('giftType')) s.push(`Найбільше ${g(p, 'його', 'її')} тішать ${L('giftType')}.`);
  const t = [];
  if (L('taste')) t.push(`зі смаків — ${L('taste')}`);
  if (L('aroma')) t.push(`аромати — ${L('aroma')}`);
  if (t.length) s.push(cap(t.join('; ')) + '.');
  const st = [];
  if (L('style')) st.push(`стиль — ${L('style')}`);
  if (L('colors')) st.push(`улюблені кольори — ${L('colors')}`);
  if (st.length) s.push(cap(st.join(', ')) + '.');
  if (a.now) s.push(`Зараз у фокусі: «${a.now}».`);
  if (a.media) s.push(`Улюблене з фільмів, книг, музики чи ігор: «${a.media}».`);
  if (a.renew) s.push(`Вдома час оновити: «${a.renew}».`);
  if (a.collect) s.push(`Збирає: «${a.collect}».`);
  if (a.dream) s.push(`Подарунок мрії: «${a.dream}».`);
  return s.join('\n');
}

function aiPrompt(p, a) { return buildPrompt(p, a, QUESTIONS); }

let aiModule = null;
async function aiText(prompt) {
  try {
    if (!aiModule) aiModule = await import('https://www.gstatic.com/firebasejs/12.11.0/firebase-ai.js');
    const { getAI, getGenerativeModel, GoogleAIBackend } = aiModule;
    const ai = getAI(fbApp, { backend: new GoogleAIBackend() });
    for (const m of GEMINI_MODELS) {
      try {
        const model = getGenerativeModel(ai, { model: m, generationConfig: { temperature: 0.5 } });
        const r = await Promise.race([
          model.generateContent(prompt),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), GEMINI_TIMEOUT_MS))
        ]);
        const t = r.response.text().trim();
        if (t) { console.log(LOG, 'AI model ok:', m); return t; }
      } catch (e) { console.warn(LOG, 'AI model failed:', m, e?.message || e); }
    }
  } catch (e) { console.warn(LOG, 'AI module failed:', e?.message || e); }
  return null;
}

async function generateSummary(pid) {
  const p = P(pid), a = S.profiles[pid]?.answers;
  if (!p || !a) return;
  S.generating[pid] = true; render();
  let text = await aiText(aiPrompt(p, a)), src = 'ai';
  if (!text) { text = templateSummary(p, a); src = 'template'; }
  try {
    await setDoc(doc(db, 'profiles', pid), { summary: text, summarySource: src, updatedAt: serverTimestamp() }, { merge: true });
    if (src === 'template') toast('Gemini зараз не відповів — збережено простий опис');
  } catch (e) { fail(e); }
  delete S.generating[pid]; render();
}

function summaryBlock(p) {
  const pr = S.profiles[p.id], a = pr?.answers;
  if (!a) return '';
  let html = '';
  if (S.generating[p.id]) html += `<div class="ai"><span class="spin"></span>Gemini пише опис, це може зайняти до хвилини…</div>`;
  else html += `<div class="summary">${esc(pr.summary || templateSummary(p, a))}</div>`;
  if (a.sizes) html += `<p class="muted mt">📏 Розміри: ${esc(a.sizes)}</p>`;
  if (picked(a, 'no').length) html += `<div class="warn">🚫 Не дарувати: ${esc(picked(a, 'no').join(', '))}</div>`;
  if (a.allergy) html += `<div class="warn"><b>⚠️ Алергії та обмеження:</b> ${esc(a.allergy)}</div>`;
  return html;
}

/* ───────────── Екрани ───────────── */
function vError() {
  return `<div class="card"><h2>Щось пішло не так 😕</h2><p class="muted">${esc(S.error)}</p>
  <button class="btn mt" data-a="reload">Оновити сторінку</button></div>`;
}

function vSetup() {
  return `<div class="hero"><h1>Перший запуск</h1><p>Додай учасників — це робиться один раз</p></div>
  <div class="card"><h3>Учасники</h3><p class="muted">Кожне ім'я з нового рядка. Пізніше все можна змінити в адмінці.</p>
  <div class="field"><textarea id="setupNames" placeholder="Наприклад:&#10;Марія&#10;Петро"></textarea></div>
  <label class="lbl">PIN для адмінки (4+ цифри)</label>
  <input id="setupPin" inputmode="numeric" maxlength="12" placeholder="Наприклад, 2027">
  <button class="btn mt" data-a="setup">Створити</button></div>`;
}

const GARLAND = (() => {
  const pts = [[30.8, 23.7], [66.4, 31.1], [101.6, 32.3], [136.4, 27.3], [171, 16], [205.6, 27.3], [240.4, 32.3], [275.6, 31.1], [311.2, 23.7]];
  return `<path d="M-5 10 Q85 52 171 16 Q257 52 347 10" fill="none" stroke="#0b2019" stroke-width="2"/>` +
    pts.map(([x, y], i) => `<circle class="glow" cx="${x}" cy="${y + 7}" r="13" fill="#f2c66d" opacity=".24"/><rect x="${x - 1.5}" y="${y - 1}" width="3" height="4" fill="#0b2019"/><ellipse cx="${x}" cy="${y + 8}" rx="4" ry="5.5" fill="${i % 2 ? '#ee7a66' : '#f2c66d'}"/>`).join('');
})();
const garland = () => `<svg class="garland" viewBox="0 0 342 50" aria-hidden="true">${GARLAND}</svg>`;
// Сніжинки за вікном: падають зверху до землі й ховаються за кучугурою
const WINDOW_SNOW = (() => {
  let h = '';
  for (let i = 0; i < 22; i++) {
    const x = 104 + Math.random() * 134, r = (0.9 + Math.random() * 1.3).toFixed(2);
    const d = (6 + Math.random() * 6).toFixed(1), dl = (-Math.random() * 12).toFixed(1);
    const dx = ((Math.random() - 0.5) * 14).toFixed(1), rest = (-150 + Math.random() * 140).toFixed(0);
    h += `<circle cx="${x.toFixed(1)}" cy="192" r="${r}" style="--d:${d}s;--dl:${dl}s;--dx:${dx}px;--rest:${rest}px"/>`;
  }
  return `<g class="winsnow" fill="#fff">${h}</g>`;
})();
const SCENE = `<svg viewBox="0 0 342 236" aria-hidden="true">
  <defs><linearGradient id="vsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2230"/><stop offset="1" stop-color="#2b5661"/></linearGradient>
  <radialGradient id="vwarm"><stop offset="0" stop-color="#f2c66d" stop-opacity=".16"/><stop offset="1" stop-color="#f2c66d" stop-opacity="0"/></radialGradient>
  <clipPath id="vwin"><path d="M100 214 V114 a71 71 0 0 1 142 0 V214Z"/></clipPath></defs>
  <ellipse cx="171" cy="140" rx="170" ry="110" fill="url(#vwarm)"/>
  <g clip-path="url(#vwin)">
    <rect x="100" y="40" width="142" height="176" fill="url(#vsky)"/>
    <circle cx="208" cy="86" r="26" fill="#f6dfa6" opacity=".14"/><circle cx="208" cy="86" r="15" fill="#f6dfa6"/>
    ${WINDOW_SNOW}
    <g fill="#10302a"><path d="M130 150 l8 12 h-4 l7 11 h-5 l7 12 h-26 l7-12 h-5 l7-11 h-4z"/><path d="M214 156 l7 10 h-4 l6 10 h-4 l6 10 h-22 l6-10 h-4 l6-10 h-4z"/></g>
    <path d="M100 188 C130 174 160 186 190 182 S230 172 242 178 V216 H100Z" fill="#e3ebe2"/>
  </g>
  <path d="M100 214 V114 a71 71 0 0 1 142 0 V214" fill="none" stroke="#fbf3e3" stroke-width="6"/>
  <path d="M171 43 V214 M100 136 H242" stroke="#fbf3e3" stroke-width="4"/>
  <rect x="82" y="212" width="178" height="10" rx="4" fill="#fbf3e3"/>
  <g transform="translate(112 190)"><rect width="22" height="22" rx="4" fill="#cf4a3d"/><path d="M22 6 h4 a5 5 0 0 1 0 10 h-4" fill="none" stroke="#cf4a3d" stroke-width="3"/><path d="M7 -5 c-3-4 3-6 0-10 M14 -5 c-3-4 3-6 0-10" fill="none" stroke="#fbf3e3" stroke-width="2" stroke-linecap="round" opacity=".6"/></g>
  <g transform="translate(150 196)"><rect width="18" height="16" fill="#2d6a50"/><rect x="7" width="4" height="16" fill="#f2c66d"/><path d="M9 0 c-7-9-11 0 0 0 c7-9 11 0 0 0" fill="none" stroke="#f2c66d" stroke-width="2"/></g>
  <g transform="translate(214 186)"><circle class="glow" cx="6" cy="-8" r="18" fill="#f2c66d" opacity=".2"/><rect width="12" height="26" rx="2" fill="#fbf3e3"/><path d="M6 -13 c5 6 3 11 0 11 s-5 -5 0 -11z" fill="#f2c66d"/></g>
  ${GARLAND}
</svg>`;
function greeting() { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Доброго ранку' : h >= 12 && h < 18 ? 'Добрий день' : 'Добрий вечір'; }

function vPick() {
  const n = daysToNY();
  return `<div class="scene">${SCENE}</div>
  <div class="hero"><p class="count">${greeting()}! До Нового року ${n} ${daysWord(n)}</p>
    <h1>Хто ти?</h1>
    <p class="pick-lead">Натисни на <b>своє</b> ім’я</p>
    <p class="pick-note">Кому дарувати, обереш пізніше</p></div>
  <div class="grid">${people().map(p => `<button class="pick" data-a="pick" data-id="${esc(p.id)}">${ava(p)}<b>${esc(p.name)}</b></button>`).join('')}</div>
  <a class="footer-link" href="#admin">адмін</a>`;
}

function header() {
  const me = P(S.me);
  return `${garland()}<div class="top"><div class="who">${ava(me)}<div><small>${g(me, 'Ти увійшов як', 'Ти увійшла як')}</small><b>${esc(me.name)}</b></div></div>
  <button class="chipbtn" data-a="logout">Змінити</button></div>`;
}

const TAB_ICONS = {
  family: '<circle cx="8" cy="8" r="3.2"/><circle cx="17" cy="9.5" r="2.5"/><path d="M2.5 20c.6-4 2.6-6 5.5-6s4.9 2 5.5 6M14.5 15c2.8-.6 6 .6 7 5"/>',
  me: '<path d="M5 4h10l4 4v12H5zM9 10h6M9 14h6M9 18h3"/>',
  claims: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1-3-5-4-5-1.5S10 7 12 7zM12 7c1-3 5-4 5-1.5S14 7 12 7z"/>'
};
function tabs() {
  const t = [['family', 'Родина'], ['me', 'Моє'], ['claims', 'Я дарую']];
  return `<nav class="tabs"><div class="in">${t.map(([id, l]) => `<button class="tab ${S.tab === id && S.view === 'home' ? 'on' : ''}" data-a="tab" data-t="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICONS[id]}</svg>${l}</button>`).join('')}</div></nav>`;
}

function vFamily() {
  const others = people().filter(p => p.id !== S.me);
  return `<div class="card"><h2>Родина</h2><p class="muted">Відкрий профіль, подивись смаки та застовб подарунок.</p>
  <div class="mt">${others.map(p => {
    const done = !!S.profiles[p.id]?.answers;
    const items = S.wishes.filter(w => w.owner === p.id);
    const mine = items.filter(w => w.claimedBy === S.me).length;
    return `<div class="person" data-a="open" data-id="${esc(p.id)}">${ava(p)}
      <div class="grow"><b>${esc(p.name)}</b><div class="row wrap-row" style="gap:6px;margin-top:3px">
      ${done ? '<span class="tag ok">Анкета ✓</span>' : '<span class="tag no">Анкета ще чекає</span>'}
      <span class="tag gold">Ідей: ${items.length}</span>
      ${mine ? `<span class="tag red">Ти даруєш: ${mine}</span>` : ''}</div></div><span class="chev">›</span></div>`;
  }).join('')}</div></div>`;
}

function wishItem(w, viewerIsOwner) {
  const link = safeLink(w.link);
  let act = '';
  if (viewerIsOwner) {
    act = `<button class="btn ghost small" data-a="delWish" data-id="${esc(w.id)}">${S.confirmKey === 'del:' + w.id ? 'Точно видалити?' : 'Видалити'}</button>`;
  } else if (!w.claimedBy) {
    act = `<button class="btn small" data-a="claim" data-id="${esc(w.id)}">🎁 Застовбити</button>`;
  } else if (w.claimedBy === S.me) {
    act = `<span class="tag ok">✓ Даруєш ти</span><button class="btn ghost small" data-a="unclaim" data-id="${esc(w.id)}">Скасувати</button>`;
  } else {
    const c = P(w.claimedBy);
    act = `<span class="tag no">🔒 ${c ? `${g(c, 'Застовбив', 'Застовбила')} ${esc(c.name)}` : 'Вже застовблено'}</span>`;
  }
  // автор ідеї може її прибрати (якщо її ще не застовбив хтось інший)
  if (!viewerIsOwner && w.secret && w.addedBy === S.me && (!w.claimedBy || w.claimedBy === S.me)) {
    act += `<button class="btn ghost small" data-a="delWish" data-id="${esc(w.id)}">${S.confirmKey === 'del:' + w.id ? 'Точно видалити?' : 'Видалити ідею'}</button>`;
  }
  const cls = ['wish', w.secret ? 'secret' : '', !viewerIsOwner && w.claimedBy === S.me ? 'mine' : '', !viewerIsOwner && w.claimedBy && w.claimedBy !== S.me ? 'taken' : ''].join(' ');
  const by = w.secret && !viewerIsOwner && P(w.addedBy) ? `<div class="note">💡 Ідея від ${esc(P(w.addedBy).name)}</div>` : '';
  return `<div class="${cls}"><b>${linkify(w.title)}</b>${by}
    ${w.note ? `<div class="note">${linkify(w.note)}</div>` : ''}
    ${link ? `<a class="ilink" href="${esc(link)}" target="_blank" rel="noopener noreferrer">🔗 Відкрити на ${esc(hostOf(link))}</a>` : ''}
    <div class="act">${act}</div></div>`;
}

function vPerson() {
  const p = P(S.personId);
  if (!p) { S.view = 'home'; return vFamily(); }
  const done = !!S.profiles[p.id]?.answers;
  const own = S.wishes.filter(w => w.owner === p.id && !w.secret);
  const ideas = S.wishes.filter(w => w.owner === p.id && w.secret);
  return `<button class="back" data-a="tab" data-t="family">‹ Родина</button>
  <div class="card"><div class="row">${ava(p, ' lg')}<div><h2>${esc(p.name)}</h2>
  <span class="tag ${done ? 'ok' : 'no'}">${done ? 'Анкету пройдено' : g(p, 'Ще не пройшов анкету', 'Ще не пройшла анкету')}</span></div></div>
  ${done ? `<div class="mt">${summaryBlock(p)}</div>` : `<p class="muted mt">Як тільки ${esc(p.name)} заповнить анкету, тут з’явиться опис смаків.</p>`}
  </div>
  <div class="card"><h3>📜 Список бажань</h3>
  ${own.length ? own.map(w => wishItem(w, false)).join('') : '<div class="empty">Поки порожньо</div>'}
  </div>
  <div class="card"><h3>💡 Ідеї від родини</h3>
  <p class="hush">🤫 ${esc(p.name)} цього блоку не бачить</p>
  ${ideas.map(w => wishItem(w, false)).join('')}
  ${S.ideaOpen ? `<div class="field">${fieldLabel('iTitle', 'Що подаруєш', HELP.iTitle)}<input id="iTitle" placeholder="Наприклад, шарф" maxlength="500"></div>
    <div class="field">${fieldLabel('iNote', 'Примітка', HELP.iNote, true)}<input id="iNote" placeholder="Колір, розмір" maxlength="500"></div>
    <div class="row mt"><button class="btn ghost" data-a="ideaToggle">Скасувати</button><button class="btn" data-a="addIdea">Додати</button></div>`
    : `<button class="btn ghost mt" data-a="ideaToggle">＋ Додати свою ідею</button>`}
  </div>`;
}

function vMe() {
  const me = P(S.me), pr = S.profiles[me.id];
  const mine = S.wishes.filter(w => w.owner === me.id && !w.secret);
  let top;
  if (!pr?.answers) {
    top = `<h2>Розкажи про себе 🎅</h2><p class="muted">${STEPS.length} короткі кроки — і родина знатиме, що тебе порадує. Займе хвилин п’ять.</p>
      <button class="btn mt" data-a="quiz">Почати анкету</button>`;
  } else if (S.editSummary) {
    top = `<h2>Редагування опису</h2>
      <div class="field">${fieldLabel('sumEdit', 'Текст опису', HELP.sumEdit)}<textarea id="sumEdit" style="min-height:180px" maxlength="2000">${esc(pr.summary || templateSummary(me, pr.answers))}</textarea></div>
      <div class="row mt"><button class="btn ghost" data-a="sumCancel">Скасувати</button><button class="btn green" data-a="sumSave">Зберегти</button></div>`;
  } else {
    top = `<h2>Твій профіль смаків</h2><p class="muted">Так тебе бачить родина.</p><div class="mt">${summaryBlock(me)}</div>
      <div class="row wrap-row mt">
        <button class="btn ghost small" data-a="sumEdit">✏️ Редагувати текст</button>
        <button class="btn ghost small" data-a="regen" ${S.generating[me.id] ? 'disabled' : ''}>✨ Перегенерувати</button>
        <button class="btn ghost small" data-a="quiz">↺ Пройти анкету заново</button>
      </div>`;
  }
  return `<div class="card">${top}</div>
  <div class="card"><h3>📜 Мій список бажань</h3>
  <p class="hush">🤫 Ти не бачиш, хто що застовбив — хай буде сюрприз</p>
  ${mine.map(w => wishItem(w, true)).join('')}
  ${wishForm()}
  </div>`;
}

function vClaims() {
  const mine = S.wishes.filter(w => w.claimedBy === S.me && P(w.owner));
  const by = {}; mine.forEach(w => (by[w.owner] = by[w.owner] || []).push(w));
  const keys = Object.keys(by);
  return `<div class="card"><h2>Я дарую</h2><p class="muted">Тут усі подарунки, які ти ${g(P(S.me), 'застовбив', 'застовбила')}. Людина цього не бачить.</p>
  ${keys.length ? keys.map(id => {
    const p = P(id);
    return `<div class="mt"><div class="row">${ava(p)}<b>${esc(p.name)}</b></div>
    ${by[id].map(w => `<div class="wish mine"><b>${linkify(w.title)}</b>${w.note ? `<div class="note">${linkify(w.note)}</div>` : ''}
    <div class="act"><button class="btn ghost small" data-a="unclaim" data-id="${esc(w.id)}">Скасувати</button></div></div>`).join('')}</div>`;
  }).join('') : '<div class="empty mt">Ще нічого не застовблено.<br>Зазирни у вкладку «Родина».</div>'}
  </div>`;
}

function quizHasVal(q, d) {
  if (q.type === 'wishes') return true;
  return q.type === 'text' ? !!String(d[q.id] || '').trim() : picked(d, q.id).length > 0;
}
function nextLabel(q, has) { return S.quiz.step === QUESTIONS.length - 1 ? 'Готово 🎉' : (!has && q.optional ? 'Пропустити' : 'Далі'); }
function syncNext() {
  const btn = document.querySelector('[data-a="next"]'); if (!btn || !S.quiz) return;
  const q = QUESTIONS[S.quiz.step], has = quizHasVal(q, S.quiz.draft);
  btn.disabled = !q.optional && !has; btn.textContent = nextLabel(q, has);
}

function vQuiz() {
  const q = QUESTIONS[S.quiz.step], d = S.quiz.draft, n = QUESTIONS.length, i = S.quiz.step;
  const withOptions = ['multi', 'single', 'colors'].includes(q.type);
  let body = '';
  if (q.type === 'multi' || q.type === 'single') {
    const sel = q.type === 'multi' ? (d[q.id] || []) : [d[q.id]];
    body = `<div class="chips">${q.options.map(o => `<button class="chip ${sel.includes(o) ? 'on' : ''}" data-a="opt" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
  } else if (q.type === 'colors') {
    const sel = d.colors || [];
    body = `<div class="chips">${COLORS.map(([nm, c]) => `<button class="chip swatch ${sel.includes(nm) ? 'on' : ''}" data-a="opt" data-v="${esc(nm)}"><i style="background:${c}"></i>${esc(nm)}</button>`).join('')}</div>`;
  } else if (q.type === 'wishes') {
    const mine = S.wishes.filter(w => w.owner === S.me && !w.secret);
    body = `${mine.map(w => wishItem(w, true)).join('')}
    ${wishForm()}`;
  } else {
    body = `<div class="field"><textarea id="qText" data-bind="quiz" aria-labelledby="qTitle" maxlength="300" placeholder="${esc(q.placeholder || '')}">${esc(d[q.id] || '')}</textarea></div>`;
  }
  if (withOptions) body += `<div class="divider"></div>${fieldLabel('qOwn', 'Власна відповідь', HELP.qOwn, true)}
    <input id="qOwn" data-bind="quizOwn" maxlength="120" placeholder="Напиши свій варіант" value="${esc(d[q.id + 'Own'] || '')}">`;
  const hasVal = quizHasVal(q, d);
  return `<button class="back" data-a="quizExit">✕ Вийти</button>
  <div class="qstepname"><b>Крок ${q.step + 1} з ${STEPS.length}.</b> ${esc(STEPS[q.step]?.title || '')}</div>
  <div class="qstep">Питання ${i + 1} з ${n}</div>
  <div class="progress"><i style="width:${i / n * 100}%"></i></div>
  <div class="card"><div class="qhead"><h2 id="qTitle">${esc(q.title)}</h2>${q.help ? hintBtn('q_' + q.id) : ''}</div>${q.help ? hintText('q_' + q.id, q.help) : ''}${q.hint ? `<p class="muted">${esc(q.hint)}</p>` : ''}${q.optional ? '<p class="muted">Можна пропустити</p>' : ''}
  ${body}</div>
  <div class="actions">
    ${i > 0 ? '<button class="btn ghost" data-a="prev">Назад</button>' : ''}
    <button class="btn" data-a="next" ${!q.optional && !hasVal ? 'disabled' : ''}>${nextLabel(q, hasVal)}</button>
  </div>`;
}

/* ───────────── Адмінка ───────────── */
function vAdminLogin() {
  return `<button class="back" data-a="adminExit">‹ На головну</button>
  <div class="card"><h2>Адмінка</h2><p class="muted">Введи PIN.</p>
  <div class="field"><label class="flabel" for="admPin">PIN</label><input id="admPin" type="password" inputmode="numeric" maxlength="12" placeholder="PIN"></div>
  <button class="btn mt" data-a="adminLogin">Увійти</button></div>`;
}

function vAdmin() {
  if (!S.admDraft) S.admDraft = people().map(p => ({ ...p }));
  const ck = k => S.confirmKey === k;
  return `<button class="back" data-a="adminExit">‹ На головну</button>
  <div class="card"><h2>Учасники</h2><p class="muted">Ім’я, рід та іконка. Зміни застосуються після «Зберегти».</p>
  <div class="adm-head"><span>Ім’я</span><span>Рід</span><span></span></div>
  ${S.admDraft.map((p, i) => `<div class="adm-row">
    <input data-bind="adm" data-i="${i}" data-k="name" value="${esc(p.name)}" maxlength="40">
    <select data-bind="adm" data-i="${i}" data-k="f"><option value="1" ${p.f ? 'selected' : ''}>Ж</option><option value="0" ${!p.f ? 'selected' : ''}>Ч</option></select>
    <button class="x" data-a="admDel" data-i="${i}" aria-label="Видалити">✕</button>
    <select class="avsel" data-bind="adm" data-i="${i}" data-k="e" aria-label="Іконка">${AVATAR_KEYS.includes(p.e) ? '' : `<option value="${esc(p.e)}" selected>${esc(p.e)}</option>`}${AVATAR_KEYS.map(k => `<option value="${k}" ${p.e === k ? 'selected' : ''}>${AVATAR_LABELS[k]}</option>`).join('')}</select></div>`).join('')}
  <div class="row mt"><button class="btn ghost" data-a="admAdd">＋ Додати</button><button class="btn green" data-a="admSave">Зберегти</button></div>
  </div>

  <div class="card"><h2>Анкети й описи</h2>
  ${people().map(p => {
    const pr = S.profiles[p.id];
    return `<div class="adm-person"><div class="row">${ava(p)}<b style="flex:1">${esc(p.name)}</b>
      <span class="tag ${pr?.answers ? 'ok' : 'no'}">${pr?.answers ? 'пройдено' : 'немає'}</span></div>
      ${pr?.answers ? (S.admEditSum === p.id
        ? `<div class="field"><textarea id="admSum" style="min-height:160px">${esc(pr.summary || templateSummary(p, pr.answers))}</textarea></div>
           <div class="row mt"><button class="btn ghost small" data-a="admSumCancel">Скасувати</button><button class="btn green small" data-a="admSumSave" data-id="${esc(p.id)}">Зберегти</button></div>`
        : `<p class="muted mt" style="white-space:pre-line">${S.generating[p.id] ? 'Gemini пише…' : esc((pr.summary || '').slice(0, 220))}${(pr.summary || '').length > 220 ? '…' : ''}</p>
           <div class="row wrap-row mt">
             <button class="btn ghost small" data-a="admSumEdit" data-id="${esc(p.id)}">✏️ Текст</button>
             <button class="btn ghost small" data-a="admRegen" data-id="${esc(p.id)}">✨ Gemini</button>
             <button class="btn ghost small" data-a="admReset" data-id="${esc(p.id)}">${ck('reset:' + p.id) ? 'Точно скинути?' : '↺ Скинути анкету'}</button>
           </div>`) : ''}
    </div>`;
  }).join('')}
  </div>

  <div class="card"><h2>Усі подарунки</h2>
  ${S.wishes.length ? S.wishes.map(w => {
    const o = P(w.owner), c = P(w.claimedBy);
    return `<div class="wish ${w.secret ? 'secret' : ''}"><b>${linkify(w.title)}</b>
      <div class="note">Для: ${esc(o?.name || '—')}${w.secret ? ` · ідея від ${esc(P(w.addedBy)?.name || '—')}` : ''} · ${c ? `дарує ${esc(c.name)}` : 'вільно'}</div>
      <div class="act">${w.claimedBy ? `<button class="btn ghost small" data-a="admUnclaim" data-id="${esc(w.id)}">Зняти бронь</button>` : ''}
      <button class="btn ghost small" data-a="admDelWish" data-id="${esc(w.id)}">${ck('adel:' + w.id) ? 'Точно видалити?' : 'Видалити'}</button></div></div>`;
  }).join('') : '<div class="empty">Поки нічого</div>'}
  </div>

  <div class="card"><h2>PIN</h2>
  <div class="field"><label class="flabel" for="admNewPin">Новий PIN</label><input id="admNewPin" inputmode="numeric" maxlength="12" placeholder="Новий PIN"></div>
  <button class="btn ghost mt" data-a="admPinSave">Змінити PIN</button>
  <button class="btn mt" data-a="adminLogout">Вийти з адмінки</button></div>`;
}

/* ───────────── Рендер ───────────── */
function view() {
  if (S.error) return vError();
  if (S.settings === undefined || !S.loaded.profiles || !S.loaded.wishes) return `<div class="loading">🎄<br>Завантаження…</div>`;
  if (S.settings === null) return vSetup();
  if (isAdminRoute()) return S.admin ? vAdmin() : vAdminLogin();
  if (!S.me || !P(S.me)) return vPick();
  if (S.view === 'quiz' && S.quiz) return vQuiz();
  let html = header();
  if (S.view === 'person') html += vPerson();
  else html += ({ family: vFamily, me: vMe, claims: vClaims }[S.tab] || vFamily)();
  return html + tabs();
}

function render() {
  const app = document.getElementById('app');
  const saved = {};
  app.querySelectorAll('input[id],textarea[id]').forEach(el => { if (!el.dataset.bind) saved[el.id] = el.value; });
  const act = document.activeElement;
  const actId = act && app.contains(act) && act.id ? act.id : null;
  let sel = null; try { sel = actId ? [act.selectionStart, act.selectionEnd] : null; } catch {}
  app.dataset.view = !S.error && S.view === 'quiz' && S.quiz && S.me && !isAdminRoute() ? 'quiz' : '';
  app.innerHTML = view();
  for (const [id, v] of Object.entries(saved)) {
    if (S.clear.includes(id)) continue;
    const el = document.getElementById(id); if (el && !el.dataset.bind) el.value = v;
  }
  S.clear = [];
  if (actId) { const el = document.getElementById(actId); if (el) { el.focus(); try { if (sel) el.setSelectionRange(sel[0], sel[1]); } catch {} } }
}

function fail(e) {
  console.error(LOG, e);
  const msg = String(e?.code || e?.message || e);
  if (msg.includes('permission')) toast('Немає доступу до бази — перевір правила Firestore');
  else toast('Не вдалося зберегти. Спробуй ще раз');
}

/* ───────────── Дії ───────────── */
const val = id => (document.getElementById(id)?.value || '').trim();

async function onAction(el) {
  const a = el.dataset.a, id = el.dataset.id;
  if (a !== 'delWish' && a !== 'admReset' && a !== 'admDelWish') S.confirmKey = null;

  switch (a) {
    case 'reload': location.reload(); return;
    case 'setup': {
      const names = val('setupNames').split('\n').map(s => s.trim()).filter(Boolean);
      const pin = val('setupPin');
      if (!names.length) return toast('Додай хоча б одне ім’я');
      if (pin.length < 4) return toast('PIN має бути від 4 символів');
      const list = names.map((n, i) => ({ id: 'p_' + uid(), name: n.slice(0, 40), f: guessFemale(n) ? 1 : 0, e: AVATAR_KEYS[i % AVATAR_KEYS.length] }));
      try { await setDoc(doc(db, 'meta', 'settings'), { people: list, adminPinHash: await sha256(pin) }); toast('Готово! 🎉'); }
      catch (e) { fail(e); }
      return;
    }
    case 'pick': S.me = id; store.set('podarunky.me', id); S.view = 'home'; S.tab = S.profiles[id]?.answers ? 'family' : 'me'; break;
    case 'logout': S.me = null; store.set('podarunky.me', null); S.view = 'home'; break;
    case 'tab': S.view = 'home'; S.tab = el.dataset.t; S.ideaOpen = false; S.editSummary = false; window.scrollTo(0, 0); break;
    case 'open': S.view = 'person'; S.personId = id; S.ideaOpen = false; window.scrollTo(0, 0); break;

    case 'claim':
      try {
        await runTransaction(db, async tx => {
          const ref = doc(db, 'wishes', id); const s = await tx.get(ref);
          if (!s.exists()) throw new Error('gone');
          if (s.data().claimedBy) throw new Error('taken');
          tx.update(ref, { claimedBy: S.me });
        });
        toast('Застовблено! 🎁');
      } catch (e) { e.message === 'taken' ? toast('Хтось уже встиг застовбити 🙈') : fail(e); }
      return;
    case 'unclaim':
      try {
        await runTransaction(db, async tx => {
          const ref = doc(db, 'wishes', id); const s = await tx.get(ref);
          if (s.exists() && s.data().claimedBy === S.me) tx.update(ref, { claimedBy: null });
        });
        toast('Бронь знято');
      } catch (e) { fail(e); }
      return;
    case 'delWish':
      if (S.confirmKey !== 'del:' + id) { S.confirmKey = 'del:' + id; break; }
      S.confirmKey = null;
      try { await deleteDoc(doc(db, 'wishes', id)); } catch (e) { fail(e); }
      return;
    case 'addWish': {
      const t = val('wTitle'); if (!t) return toast('Напиши, що хочеш');
      try {
        await addDoc(collection(db, 'wishes'), { owner: S.me, addedBy: S.me, secret: false, title: t.slice(0, 500), link: val('wLink').slice(0, 400), note: val('wNote').slice(0, 500), claimedBy: null, createdAt: serverTimestamp() });
        S.clear = ['wTitle', 'wLink', 'wNote']; toast('Додано до списку ✨');
      } catch (e) { fail(e); }
      break;
    }
    case 'ideaToggle': S.ideaOpen = !S.ideaOpen; break;
    case 'hint': S.hints.has(id) ? S.hints.delete(id) : S.hints.add(id); break;
    case 'addIdea': {
      const t = val('iTitle'); if (!t) return toast('Напиши ідею');
      try {
        await addDoc(collection(db, 'wishes'), { owner: S.personId, addedBy: S.me, secret: true, title: t.slice(0, 500), link: '', note: val('iNote').slice(0, 500), claimedBy: null, createdAt: serverTimestamp() });
        S.ideaOpen = false; toast('Ідею додано. Якщо даруєш її ти, натисни «Застовбити» 🎁');
      } catch (e) { fail(e); }
      break;
    }

    case 'quiz': {
      const draft = JSON.parse(JSON.stringify(S.profiles[S.me]?.answers || {}));
      // якщо питання стало «кілька варіантів», стара відповідь-рядок перетворюється на список
      QUESTIONS.forEach(q => { if (q.type === 'multi' && typeof draft[q.id] === 'string') draft[q.id] = draft[q.id] ? [draft[q.id]] : []; });
      S.view = 'quiz'; S.quiz = { step: 0, draft }; window.scrollTo(0, 0); break;
    }
    case 'quizExit': S.view = 'home'; S.tab = 'me'; S.quiz = null; break;
    case 'opt': {
      const q = QUESTIONS[S.quiz.step], d = S.quiz.draft, v = el.dataset.v;
      if (q.type === 'single') d[q.id] = d[q.id] === v ? '' : v;
      else {
        const arr = d[q.id] || []; const k = arr.indexOf(v);
        if (k >= 0) arr.splice(k, 1);
        else { if (q.type === 'colors' && arr.length >= 5) return toast('Не більше п’яти'); arr.push(v); }
        d[q.id] = arr;
      }
      break;
    }
    case 'prev': S.quiz.step--; break;
    case 'next':
      if (QUESTIONS[S.quiz.step].type === 'wishes' && val('wTitle')) {
        try { await addDoc(collection(db, 'wishes'), { owner: S.me, addedBy: S.me, secret: false, title: val('wTitle').slice(0, 500), link: val('wLink').slice(0, 400), note: val('wNote').slice(0, 500), claimedBy: null, createdAt: serverTimestamp() }); S.clear = ['wTitle', 'wLink', 'wNote']; }
        catch (e) { fail(e); }
      }
      if (S.quiz.step < QUESTIONS.length - 1) { S.quiz.step++; window.scrollTo(0, 0); break; }
      {
        const answers = S.quiz.draft, me = S.me;
        S.quiz = null; S.view = 'home'; S.tab = 'me'; S.editSummary = false;
        try {
          await setDoc(doc(db, 'profiles', me), { answers, updatedAt: serverTimestamp() }, { merge: true });
          S.profiles[me] = { ...(S.profiles[me] || {}), answers };
          toast('Анкету збережено 🎉');
          generateSummary(me);
        } catch (e) { fail(e); }
      }
      break;

    case 'sumEdit': S.editSummary = true; break;
    case 'sumCancel': S.editSummary = false; break;
    case 'sumSave':
      try { await setDoc(doc(db, 'profiles', S.me), { summary: val('sumEdit'), summarySource: 'manual', updatedAt: serverTimestamp() }, { merge: true }); S.editSummary = false; toast('Опис збережено'); }
      catch (e) { fail(e); }
      break;
    case 'regen': generateSummary(S.me); return;

    /* адмінка */
    case 'adminExit': history.replaceState(null, '', location.pathname); break;
    case 'adminLogin':
      if ((await sha256(val('admPin'))) === S.settings.adminPinHash) { S.admin = true; store.sset('podarunky.admin', '1'); S.admDraft = null; }
      else return toast('Невірний PIN');
      break;
    case 'adminLogout': S.admin = false; store.sset('podarunky.admin', '0'); history.replaceState(null, '', location.pathname); break;
    case 'admAdd': S.admDraft.push({ id: 'p_' + uid(), name: '', f: 0, e: AVATAR_KEYS[S.admDraft.length % AVATAR_KEYS.length] }); break;
    case 'admDel': S.admDraft.splice(+el.dataset.i, 1); break;
    case 'admSave': {
      const list = S.admDraft.map(p => ({ ...p, name: p.name.trim().slice(0, 40), e: (p.e || '🎁').trim() })).filter(p => p.name);
      try { await updateDoc(doc(db, 'meta', 'settings'), { people: list }); S.admDraft = null; toast('Учасників збережено'); } catch (e) { fail(e); }
      break;
    }
    case 'admSumEdit': S.admEditSum = id; break;
    case 'admSumCancel': S.admEditSum = null; break;
    case 'admSumSave':
      try { await setDoc(doc(db, 'profiles', id), { summary: val('admSum'), summarySource: 'manual', updatedAt: serverTimestamp() }, { merge: true }); S.admEditSum = null; toast('Збережено'); }
      catch (e) { fail(e); }
      break;
    case 'admRegen': generateSummary(id); return;
    case 'admReset':
      if (S.confirmKey !== 'reset:' + id) { S.confirmKey = 'reset:' + id; break; }
      S.confirmKey = null;
      try { await setDoc(doc(db, 'profiles', id), { answers: deleteField(), summary: deleteField(), summarySource: deleteField() }, { merge: true }); toast('Анкету скинуто'); }
      catch (e) { fail(e); }
      return;
    case 'admUnclaim':
      try { await updateDoc(doc(db, 'wishes', id), { claimedBy: null }); toast('Бронь знято'); } catch (e) { fail(e); }
      return;
    case 'admDelWish':
      if (S.confirmKey !== 'adel:' + id) { S.confirmKey = 'adel:' + id; break; }
      S.confirmKey = null;
      try { await deleteDoc(doc(db, 'wishes', id)); } catch (e) { fail(e); }
      return;
    case 'admPinSave': {
      const pin = val('admNewPin'); if (pin.length < 4) return toast('PIN має бути від 4 символів');
      try { await updateDoc(doc(db, 'meta', 'settings'), { adminPinHash: await sha256(pin) }); S.clear = ['admNewPin']; toast('PIN змінено'); } catch (e) { fail(e); }
      break;
    }
  }
  render();
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  onAction(el).catch(fail);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.bind === 'quiz' && S.quiz) {
    S.quiz.draft[QUESTIONS[S.quiz.step].id] = t.value; syncNext();
  } else if (t.dataset.bind === 'quizOwn' && S.quiz) {
    S.quiz.draft[QUESTIONS[S.quiz.step].id + 'Own'] = t.value; syncNext();
  } else if (t.dataset.bind === 'adm' && S.admDraft) {
    const row = S.admDraft[+t.dataset.i]; if (!row) return;
    row[t.dataset.k] = t.dataset.k === 'f' ? +t.value : t.value;
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.bind === 'adm' && t.dataset.k === 'f' && S.admDraft) S.admDraft[+t.dataset.i].f = +t.value;
});
window.addEventListener('hashchange', () => { S.confirmKey = null; render(); });

/* ───────────── Боке на фоні ───────────── */
(() => {
  const colors = ['242,198,109', '242,198,109', '238,122,102', '246,223,166', '159,211,176'];
  const el = document.createElement('div');
  el.className = 'bokeh'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = Array.from({ length: 16 }, (_, i) => {
    const s = Math.round(40 + Math.random() * 110), c = colors[i % colors.length];
    return `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;width:${s}px;height:${s}px;margin:${-s / 2}px 0 0 ${-s / 2}px;` +
      `background:radial-gradient(circle closest-side,rgba(${c},1) 0,rgba(${c},.85) 45%,rgba(${c},0) 100%);` +
      `--lo:${(0.04 + Math.random() * 0.05).toFixed(3)};--hi:${(0.14 + Math.random() * 0.14).toFixed(3)};--d:${(5 + Math.random() * 6).toFixed(1)}s;--dl:${(-Math.random() * 10).toFixed(1)}s"></i>`;
  }).join('');
  document.body.prepend(el);
})();

/* ───────────── Запуск ───────────── */
let subscribed = false;
function subscribe() {
  if (subscribed) return; subscribed = true;
  const onErr = e => { console.error(LOG, e); S.error = String(e?.code || '').includes('permission') ? 'База даних не пускає: потрібно налаштувати правила доступу Firestore.' : 'Не вдалося з’єднатися з базою даних.'; render(); };
  onSnapshot(doc(db, 'meta', 'settings'), s => { S.settings = s.exists() ? s.data() : null; S.loaded.settings = true; render(); }, onErr);
  onSnapshot(collection(db, 'profiles'), qs => { const m = {}; qs.forEach(d => { m[d.id] = d.data(); }); S.profiles = m; S.loaded.profiles = true; render(); }, onErr);
  onSnapshot(collection(db, 'wishes'), qs => {
    S.wishes = qs.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
    S.loaded.wishes = true; render();
  }, onErr);
}

onAuthStateChanged(auth, user => { if (user) subscribe(); });
signInAnonymously(auth).catch(e => {
  console.error(LOG, e);
  S.error = String(e?.code || '').includes('admin-restricted') || String(e?.code || '').includes('operation-not-allowed')
    ? 'У Firebase не увімкнено анонімний вхід (Authentication → Anonymous).'
    : 'Не вдалося підключитися до Firebase.';
  render();
});
