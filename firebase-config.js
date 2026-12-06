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
export const GEMINI_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash'];
