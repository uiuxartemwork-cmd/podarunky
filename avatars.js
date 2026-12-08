// Міні-ілюстрації учасників (картинки в папці avatars/). Ключ зберігається в полі «e» учасника.
const ART = {
  deer: 'Олень', pug: 'Мопс', cat: 'Кіт', alpaca: 'Альпака',
  goat: 'Козенятко', guinea: 'Морська свинка', redpanda: 'Червона панда', spaniel: 'Кокер-спанієль'
};

export const AVATAR_KEYS = Object.keys(ART);
export const AVATAR_LABELS = { ...ART };

// Повертає картинку або порожній рядок, якщо це не ключ ілюстрації (наприклад, емодзі).
export function avatar(key) {
  return ART[key] ? `<img src="avatars/${key}.webp?v=1" alt="" width="96" height="96" decoding="async">` : '';
}
