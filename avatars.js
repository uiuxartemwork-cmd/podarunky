// Міні-ілюстрації учасників. Ключ зберігається в полі «e» учасника.
// m() дзеркалить ліву половину на праву, щоб мордочки були симетричні.
const m = s => s + `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`;
const eyes = (x, y, r = 2.7) => m(`<circle cx="${x}" cy="${y}" r="${r}" fill="#2b2420"/><circle cx="${x + .9}" cy="${y - .9}" r=".8" fill="#fff"/>`);
const ink = 'fill="none" stroke="#2b2420" stroke-width="1.6" stroke-linecap="round"';
// Стиль «з контуром»: товста темна лінія, пласкі кольори, очі-крапки, рум'янець
const O = 'stroke="#3b2b22" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
const dot = (x, y, r = 2.6) => m(`<circle cx="${x}" cy="${y}" r="${r}" fill="#2b2420"/>`);
const blush = (x, y, rx = 3.4, ry = 2.3) => m(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#f5a9a0" opacity=".75"/>`);

const ART = {
  deer: { label: 'Олень', bg: '#d9e6ee', art:
    m('<path d="M26 27L25 19.5L21.5 13.5M25 19.5L28 13.5" fill="none" stroke="#4a3426" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>') +
    m(`<ellipse cx="15" cy="29.5" rx="8" ry="6.2" transform="rotate(20 15 29.5)" fill="#d4a36d" ${O}/><ellipse cx="14.6" cy="29.2" rx="4.6" ry="3.4" transform="rotate(20 14.6 29.2)" fill="#fdf6ea"/><path d="M14.6 30.9c-1.9-1.2-2.4-2.6-1.3-3.4c.6-.4 1.3 0 1.3.5c0-.5.7-.9 1.3-.5c1.1.8.6 2.2-1.3 3.4z" fill="#f4a3a8"/>`) +
    '<ellipse cx="32" cy="39" rx="18" ry="15.5" fill="#d4a36d"/>' +
    '<path d="M15.4 45Q32 37 48.6 45A18 15.5 0 0 1 15.4 45Z" fill="#fdf6ea"/>' +
    '<g fill="#fdf6ea"><ellipse cx="32" cy="27.5" rx="1.4" ry="2"/><ellipse cx="28.6" cy="30.6" rx="1.3" ry="1.7"/><ellipse cx="35.4" cy="30.6" rx="1.3" ry="1.7"/></g>' +
    blush(22, 45.8) + dot(25, 41.5) + '<ellipse cx="32" cy="44.2" rx="1.7" ry="1.2" fill="#6b4a36"/>' +
    `<ellipse cx="32" cy="39" rx="18" ry="15.5" fill="none" ${O}/>` },

  pug: { label: 'Мопс', bg: '#dbe7dc', art:
    m('<path d="M15 20q-6 10 3 19l9-15z" fill="#4a3a2e"/>') +
    '<circle cx="32" cy="36" r="18" fill="#e6c48f"/><path d="M26 24.5q6-3 12 0" fill="none" stroke="#c9a36b" stroke-width="2" stroke-linecap="round"/>' +
    '<ellipse cx="32" cy="44" rx="11.5" ry="9" fill="#5b4636"/>' +
    m('<circle cx="23" cy="34" r="4.8" fill="#fff"/><circle cx="23.6" cy="34.4" r="3.1" fill="#2b2420"/><circle cx="24.6" cy="33.3" r=".9" fill="#fff"/>') +
    '<ellipse cx="32" cy="40.5" rx="3.4" ry="2.3" fill="#1f1713"/><path d="M32 43v2.5M27.5 47q4.5 3 9 0" fill="none" stroke="#1f1713" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M30 48.6q2 4.4 4 0z" fill="#ee8d8d"/>' },

  cat: { label: 'Кіт', bg: '#d9e6ee', art:
    m(`<path d="M14.5 32L16 14.5L29 23Z" fill="#bba58f" ${O}/><path d="M17.6 27L18.3 19L24.5 23Z" fill="#f6c3b6"/>`) +
    '<ellipse cx="32" cy="37" rx="19" ry="15.5" fill="#fffdf8"/>' +
    '<path d="M13.2 35Q24 36 28 31Q31 27.5 32 27.5Q33 27.5 36 31Q40 36 50.8 35A19 15.5 0 0 0 13.2 35Z" fill="#bba58f"/>' +
    '<path d="M28 23.2v3M32 22.6v3.6M36 23.2v3" stroke="#9c8670" stroke-width="2.2" stroke-linecap="round"/>' +
    blush(21.5, 44.5) + dot(25.5, 40, 2.8) +
    '<path d="M28.8 43.4q1.6 2 3.2 0q1.6 2 3.2 0" fill="none" stroke="#2b2420" stroke-width="1.7" stroke-linecap="round"/>' +
    `<ellipse cx="32" cy="37" rx="19" ry="15.5" fill="none" ${O}/>` +
    m('<path d="M5.5 40.5h7.8M6.5 46l6.8-1.6" stroke="#3b2b22" stroke-width="2.2" stroke-linecap="round"/>') },

  alpaca: { label: 'Альпака', bg: '#e9ab9b', art:
    m('<ellipse cx="22" cy="15" rx="3.6" ry="7" transform="rotate(-14 22 15)" fill="#e6d2ae"/>') +
    '<rect x="22" y="44" width="20" height="24" rx="8" fill="#f6ead3"/><rect x="21" y="54" width="22" height="6" rx="3" fill="#cf4a3d"/>' +
    '<g fill="#f6ead3"><circle cx="24" cy="23" r="8"/><circle cx="32" cy="19" r="9"/><circle cx="40" cy="23" r="8"/><circle cx="20" cy="31" r="7"/><circle cx="44" cy="31" r="7"/><ellipse cx="32" cy="36" rx="13" ry="15"/></g>' +
    '<ellipse cx="32" cy="42.5" rx="7.5" ry="5.8" fill="#fffaf0"/><path d="M30 40h4l-2 2.5z" fill="#8a6a4a"/>' +
    '<path d="M32 42.5v2.3M29 46q3 2 6 0" fill="none" stroke="#8a6a4a" stroke-width="1.5" stroke-linecap="round"/>' +
    m('<circle cx="21.5" cy="39" r="2.6" fill="#f1a9a0" opacity=".6"/>') + eyes(25.5, 33.5) },

  goat: { label: 'Козенятко', bg: '#9fc4ac', art:
    `<ellipse cx="32" cy="60" rx="15" ry="12" fill="#fffdf8" ${O}/>` +
    m(`<path d="M23.6 23.5Q22.2 17.6 25.8 15.2Q30.4 16 30.2 22.2Z" fill="#d9b48a" ${O}/><path d="M24.6 19.6l2.6.5M25.6 17.2l2 .4" stroke="#a5825c" stroke-width="1.5" stroke-linecap="round"/>`) +
    m(`<path d="M20 27Q11.5 25.2 8.6 28.2Q8 32.8 12.2 33.2Q16.5 33.6 20 32.6Z" fill="#fffdf8" ${O}/>`) +
    '<ellipse cx="32" cy="34" rx="14.5" ry="14" fill="#fffdf8"/>' +
    '<path d="M26.5 26q-1.4-4.6 2.6-5q2.6-2.8 5.6-.2q3.6.2 2.6 4" fill="none" stroke="#3b2b22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    blush(22.5, 39.5) + dot(26, 35) +
    '<path d="M30.8 37.9h2.4l-1.2 1.4z" fill="#2b2420" stroke="#2b2420" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M32 39.5q-1 1.6-2.5.8M32 39.5q1 1.6 2.5.8" fill="none" stroke="#2b2420" stroke-width="1.6" stroke-linecap="round"/>' +
    `<ellipse cx="32" cy="34" rx="14.5" ry="14" fill="none" ${O}/>` },

  guinea: { label: 'Морська свинка', bg: '#fbe9bd', art: '<g transform="translate(0 -2)">' +
    `<ellipse cx="24" cy="54.5" rx="4.2" ry="2.8" fill="#8a5a3c" ${O}/><ellipse cx="40" cy="54.5" rx="4.2" ry="2.8" fill="#8a5a3c" ${O}/>` +
    `<ellipse cx="13.5" cy="25" rx="6.8" ry="4.6" transform="rotate(-30 13.5 25)" fill="#f2b8a6" ${O}/>` +
    `<ellipse cx="50.5" cy="25" rx="6.8" ry="4.6" transform="rotate(30 50.5 25)" fill="#8a5a3c" ${O}/>` +
    '<ellipse cx="32" cy="37" rx="22" ry="17.5" fill="#fffdf8"/>' +
    '<path d="M35.8 19.8C31 28 37 34 38.5 38C40 42 35 45 37.5 48C39 50 36 52.5 37.7 53.9A22 17.5 0 0 0 35.8 19.8Z" fill="#efb064"/>' +
    blush(19.5, 40, 3.8, 2.7) + dot(23, 34.5, 2.7) +
    '<path d="M32 40.4c-1.8-1.1-2.4-2.4-1.3-3.2c.6-.4 1.3 0 1.3.5c0-.5.7-.9 1.3-.5c1.1.8.5 2.1-1.3 3.2z" fill="#e8897b"/>' +
    '<path d="M32 40.6v1.4M29.8 43.6L32 42L34.2 43.6" fill="none" stroke="#2b2420" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M29.6 46.4h4.8" stroke="#e8a090" stroke-width="1.8" stroke-linecap="round"/>' +
    `<ellipse cx="32" cy="37" rx="22" ry="17.5" fill="none" ${O}/></g>` },

  redpanda: { label: 'Червона панда', bg: '#dbe7dc', art:
    m(`<path d="M14 31L15.5 13.5L29 21Z" fill="#fff8ee" ${O}/><path d="M17.2 26L17.8 18.2L24.4 21.8Z" fill="#7a3a1c"/>`) +
    '<ellipse cx="32" cy="36" rx="21" ry="17" fill="#f08a3c"/>' +
    '<path d="M12.4 42Q32 36 51.6 42A21 17 0 0 1 12.4 42Z" fill="#fff8ee"/>' +
    m('<path d="M19 39.3Q22.5 45 22.8 51.2Q25 52.6 27.3 52.4Q27 45 25.8 39.6Q22.4 38.8 19 39.3Z" fill="#8a3a1c"/>') +
    '<ellipse cx="32" cy="46.5" rx="7.5" ry="6.5" fill="#fff8ee"/>' +
    m('<ellipse cx="23.5" cy="30.5" rx="3.2" ry="1.9" fill="#fff8ee"/>') +
    m('<circle cx="24.5" cy="37.5" r="3.4" fill="#2b2420"/><circle cx="25.6" cy="36.3" r="1.1" fill="#fff"/>') +
    '<path d="M29.6 42.4h4.8q-.4 2.2-2.4 2.6q-2-.4-2.4-2.6z" fill="#2b2420"/>' +
    '<path d="M32 45v1M28.6 46.2q1.7 2 3.4 0q1.7 2 3.4 0" fill="none" stroke="#2b2420" stroke-width="1.7" stroke-linecap="round"/>' +
    `<ellipse cx="32" cy="36" rx="21" ry="17" fill="none" ${O}/>` },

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
