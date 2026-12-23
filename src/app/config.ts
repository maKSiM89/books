// Налаштування сайту. Тут — усе, що можна міняти без правки решти коду.
export const SITE_CONFIG = {
  // Замовлення потрапляють у Google Form (відповіді → Google Таблиця).
  // Лист про нові замовлення: форма → «Відповіді» → ⋮ → «Отримувати сповіщення».
  // Форма має бути без обов'язкового входу в Google-акаунт.
  GOOGLE_FORM: {
    ID: '1FAIpQLSct9-b0btw8qbdeS7qw0RRImgSpwklsDfKq1OsEiQsh18m-TQ',
    NAME: 'entry.1941843121',
    PHONE: 'entry.1255011433',
    BOOK: 'entry.1608626145',
  },

  // Банка Monobank (QR-код у assets/img/QR.png веде на це ж посилання).
  MONO_JAR_URL: 'https://send.monobank.ua/jar/5UWeDX5sfZ',
  MONO_JAR_TITLE: 'Книжковий Миколай для закарпатських військових',

  // Картка для переказу тим, хто не має Monobank.
  CARD_NUMBER: '4874100033504526',

  CURRENCY: 'грн',
};

// ===== FIREBASE  =====
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBsru_uuMlwC_wu-9OXir8wFDnp0Jtrlp0',
  authDomain: 'books-rpzv.firebaseapp.com',
  projectId: 'books-rpzv',
  storageBucket: 'books-rpzv.firebasestorage.app',
  messagingSenderId: '187016635634',
  appId: '1:187016635634:web:919e0e79caad585014dc6b',
};
