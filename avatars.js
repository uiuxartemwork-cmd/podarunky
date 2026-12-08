// Міні-ілюстрації учасників. Ключ зберігається в полі «e» учасника.
// m() дзеркалить ліву половину на праву, щоб мордочки були симетричні.
const m = s => s + `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`;
const eyes = (x, y, r = 2.7) => m(`<circle cx="${x}" cy="${y}" r="${r}" fill="#2b2420"/><circle cx="${x + .9}" cy="${y - .9}" r=".8" fill="#fff"/>`);
const ink = 'fill="none" stroke="#2b2420" stroke-width="1.6" stroke-linecap="round"';

const ART = {
  deer: { label: 'Олень', bg: '#d9e6ee', art:
    m('<path d="M24 22V9M24 15l-6-5M24 12l5-5" fill="none" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>') +
    m('<ellipse cx="13" cy="28" rx="7.5" ry="4.2" transform="rotate(-25 13 28)" fill="#c98d5a"/><ellipse cx="13.5" cy="28" rx="4.2" ry="2" transform="rotate(-25 13.5 28)" fill="#f0c9a8"/>') +
    '<ellipse cx="32" cy="38" rx="15" ry="17" fill="#c98d5a"/><ellipse cx="32" cy="47" rx="9.5" ry="7.5" fill="#f3dcc2"/>' +
    '<ellipse cx="32" cy="43.5" rx="4.2" ry="3.2" fill="#cf4a3d"/><path d="M28.5 50q3.5 2.5 7 0" ' + ink + '/>' + eyes(25, 35) },

  pug: { label: 'Мопс', bg: '#dbe7dc', art:
    m('<path d="M15 20q-6 10 3 19l9-15z" fill="#4a3a2e"/>') +
    '<circle cx="32" cy="36" r="18" fill="#e6c48f"/><path d="M26 24.5q6-3 12 0" fill="none" stroke="#c9a36b" stroke-width="2" stroke-linecap="round"/>' +
    '<ellipse cx="32" cy="44" rx="11.5" ry="9" fill="#5b4636"/>' +
    m('<circle cx="23" cy="34" r="4.8" fill="#fff"/><circle cx="23.6" cy="34.4" r="3.1" fill="#2b2420"/><circle cx="24.6" cy="33.3" r=".9" fill="#fff"/>') +
    '<ellipse cx="32" cy="40.5" rx="3.4" ry="2.3" fill="#1f1713"/><path d="M32 43v2.5M27.5 47q4.5 3 9 0" fill="none" stroke="#1f1713" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M30 48.6q2 4.4 4 0z" fill="#ee8d8d"/>' },

  cat: { label: 'Кіт', bg: '#d9e6ee', art:
    m('<path d="M14 31L16 10l14 12z" fill="#f2a352"/><path d="M18 26l1.5-10 7 6z" fill="#f6c3b6"/>') +
    '<ellipse cx="32" cy="38" rx="18.5" ry="16" fill="#f2a352"/>' +
    '<path d="M32 22.5v5M27 23.5l1 4M37 23.5l-1 4" fill="none" stroke="#d9822f" stroke-width="2.2" stroke-linecap="round"/>' +
    '<ellipse cx="32" cy="45.5" rx="8.5" ry="6" fill="#fff5e6"/><path d="M30 42h4l-2 2.6z" fill="#e9796b"/>' +
    '<path d="M32 44.6q-3 4-6 1M32 44.6q3 4 6 1" ' + ink + '/>' +
    m('<path d="M11 42l8 1.5M11 47.5l8-1" fill="none" stroke="#7a4a1c" stroke-width="1.3" stroke-linecap="round"/>') + eyes(24, 36, 2.9) },

  alpaca: { label: 'Альпака', bg: '#e9ab9b', art:
    m('<ellipse cx="22" cy="15" rx="3.6" ry="7" transform="rotate(-14 22 15)" fill="#e6d2ae"/>') +
    '<rect x="22" y="44" width="20" height="24" rx="8" fill="#f6ead3"/><rect x="21" y="54" width="22" height="6" rx="3" fill="#cf4a3d"/>' +
    '<g fill="#f6ead3"><circle cx="24" cy="23" r="8"/><circle cx="32" cy="19" r="9"/><circle cx="40" cy="23" r="8"/><circle cx="20" cy="31" r="7"/><circle cx="44" cy="31" r="7"/><ellipse cx="32" cy="36" rx="13" ry="15"/></g>' +
    '<ellipse cx="32" cy="42.5" rx="7.5" ry="5.8" fill="#fffaf0"/><path d="M30 40h4l-2 2.5z" fill="#8a6a4a"/>' +
    '<path d="M32 42.5v2.3M29 46q3 2 6 0" fill="none" stroke="#8a6a4a" stroke-width="1.5" stroke-linecap="round"/>' +
    m('<circle cx="21.5" cy="39" r="2.6" fill="#f1a9a0" opacity=".6"/>') + eyes(25.5, 33.5) },

  goat: { label: 'Козенятко', bg: '#9fc4ac', art:
    m('<path d="M23.5 20q.5-7 4.5-6.5q1.5 4-.5 7.5z" fill="#c9b08a"/>') +
    m('<ellipse cx="11.5" cy="36" rx="5.4" ry="10" transform="rotate(24 11.5 36)" fill="#fbf8f1"/><ellipse cx="11.8" cy="37" rx="2.8" ry="6.5" transform="rotate(24 11.8 37)" fill="#f4c9c0"/>') +
    '<path d="M21 51q11 7 22 0" fill="none" stroke="#cf4a3d" stroke-width="3.4" stroke-linecap="round"/><circle cx="32" cy="57" r="3.4" fill="#f2c66d"/><circle cx="32" cy="58" r="1" fill="#8a6215"/>' +
    '<ellipse cx="32" cy="36" rx="15.5" ry="16" fill="#fbf8f1"/>' +
    '<path d="M26.5 21.5q2.7-4.5 5.5-.5q2.8-4 5.5.5q-5.5 3.5-11 0z" fill="#fff"/>' +
    '<ellipse cx="32" cy="45" rx="7" ry="5" fill="#f9ded6"/><path d="M30 42.6h4l-2 2.4z" fill="#e58f8f"/>' +
    '<path d="M32 45q-2.5 2.6-4.6.8M32 45q2.5 2.6 4.6.8" ' + ink + '/>' +
    m('<circle cx="19.5" cy="41.5" r="3.2" fill="#f1a9a0" opacity=".6"/>') + eyes(24.5, 35, 3.4) },

  guinea: { label: 'Морська свинка', bg: '#fbe9bd', art:
    m('<circle cx="13.5" cy="27" r="5.4" fill="#a86838"/><circle cx="13.5" cy="27" r="2.7" fill="#e9a48f"/>') +
    '<ellipse cx="32" cy="38.5" rx="21" ry="17" fill="#c9844b"/>' +
    '<path d="M32 22c-5 7-6 18-8 33h16c-2-15-3-26-8-33z" fill="#fff3e2"/>' +
    '<path d="M27 23q5-7 10 0q-5 2.5-10 0z" fill="#a86838"/>' +
    '<ellipse cx="32" cy="44" rx="2.8" ry="1.9" fill="#e9897b"/><path d="M32 46v2M29 49.5q3 2 6 0" ' + ink + '/>' + eyes(21.5, 37, 2.9) },

  redpanda: { label: 'Червона панда', bg: '#dbe7dc', art:
    m('<ellipse cx="15.5" cy="18" rx="8.5" ry="9" fill="#c8552b"/><ellipse cx="16" cy="19" rx="5.2" ry="5.8" fill="#fff5e6"/>') +
    '<ellipse cx="32" cy="38" rx="20.5" ry="16.5" fill="#d2622f"/>' +
    m('<ellipse cx="17.5" cy="42.5" rx="7" ry="6" fill="#fff5e6"/>') +
    m('<path d="M22.5 36.5q-2.5 6 .5 11.5q3.5-4.5 3-11.5z" fill="#8a3a1c"/>') +
    '<ellipse cx="32" cy="45.5" rx="8.5" ry="6.5" fill="#fff5e6"/>' +
    m('<ellipse cx="24" cy="28.5" rx="3.2" ry="2.1" fill="#fff5e6"/>') +
    '<ellipse cx="32" cy="41.8" rx="3.1" ry="2.3" fill="#2b2420"/><path d="M32 44v2.2M28.5 47.5q3.5 2.4 7 0" ' + ink + '/>' + eyes(24.5, 35.3, 2.9) },

  spaniel: { label: 'Кокер-спанієль', bg: '#d9e6ee', art:
    m('<path d="M20 19C9 21 6 35 9 48c1 6 8 7 11 2-2-5 1-11 3-20z" fill="#a9692b"/><path d="M11.5 33q3 3 1 7M14.5 41q3 3 1.5 7" fill="none" stroke="#8c541f" stroke-width="1.5" stroke-linecap="round"/>') +
    '<ellipse cx="32" cy="34" rx="14" ry="16" fill="#d39a52"/><path d="M24 20.5q8-8 16 0q-8 3.5-16 0z" fill="#b97a36"/>' +
    '<ellipse cx="32" cy="43.5" rx="9.5" ry="7.8" fill="#f5e0bd"/><ellipse cx="32" cy="40" rx="3.7" ry="2.7" fill="#2b2420"/>' +
    '<path d="M32 42.7v3M27.5 47q4.5 3.3 9 0" ' + ink + '/><path d="M30.2 48.5q1.8 4 3.6 0z" fill="#ee8d8d"/>' + eyes(25.5, 32) }
};

export const AVATAR_KEYS = Object.keys(ART);
export const AVATAR_LABELS = Object.fromEntries(AVATAR_KEYS.map(k => [k, ART[k].label]));

// Повертає готовий SVG або порожній рядок, якщо це не ключ ілюстрації (наприклад, емодзі).
export function avatar(key) {
  const a = ART[key];
  if (!a) return '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${a.bg}"/>${a.art}</svg>`;
}
