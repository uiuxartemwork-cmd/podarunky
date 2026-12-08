// Публічна конфігурація Firebase (це не секрет — так влаштований будь-який сайт на Firebase).
export const firebaseConfig = {
  apiKey: 'AIzaSyCZIPx6RngdZ5EldPWrqT31HkxlXyVrS5Y',
  authDomain: 'podarunky-b36ae.firebaseapp.com',
  projectId: 'podarunky-b36ae',
  storageBucket: 'podarunky-b36ae.firebasestorage.app',
  messagingSenderId: '376915414379',
  appId: '1:376915414379:web:8f76cd2a7303f39625d02e'
};

// Моделі Gemini у порядку спроб: якщо перша недоступна, береться наступна.
// Перевірено 06.12.2026: gemini-3-flash-preview відповідає; 3.6/3.5-flash зависали, 2.5-flash недоступна новим проєктам.
export const GEMINI_MODELS = ['gemini-3-flash-preview', 'gemini-3.5-flash-lite'];
export const GEMINI_TIMEOUT_MS = 70000; // довгий детальний опис пишеться до хвилини
