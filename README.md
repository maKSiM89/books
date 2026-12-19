# 📚 Книжковий Миколай

Благодійний книжковий ярмарок на підтримку закарпатських військових.
Організатори: Рух підтримки закарпатських військових та ЗОУНБ ім. Ф. Потушняка.

Вимоги проєкту: [REQUIREMENTS.md](REQUIREMENTS.md)

## Структура
```
src/index.html              — оболонка сторінки (мета-теги, шрифти)
src/styles.css              — глобальні стилі (адаптив, слайдер)
src/app/config.ts           — налаштування: форма замовлень, банка Monobank, картка
src/app/*.ts                — компоненти (header, hero, catalog, book-card, photo-slider, buy-dialog, support, site-footer, toast)
public/data/books.json      — список книг (редагується вручну)
public/assets/img/books/<N>/ — фото книг (JPG)
public/CNAME                — власний домен для GitHub Pages
.github/workflows/deploy.yml — збірка й публікація на GitHub Pages
```

## Як додати книгу (вручну)
1. Покладіть фото (JPG, до ~900 px завширшки) у `public/assets/img/books/<N>/`.
2. Додайте запис у `public/data/books.json`:
```json
{ "photos": ["assets/img/books/2/1.jpg", "assets/img/books/2/2.jpg"],
  "title": "Назва", "author": "Автор", "date": 2020, "pages": 200, "price": 150, "status": "sell" }
```
`status`: `sell` (продаж) · `progress` (показується як «Заброньовано») · `sold` (ховається). `date` — рік випуску, `author` — автор.

## Замовлення
Форма «Придбати» (ім'я + телефон) надсилає замовлення (ім'я, телефон, книга) у Google Form; відповіді збираються в Google Таблиці.
Ідентифікатори форми й полів — `GOOGLE_FORM` у `src/app/config.ts`. Сповіщення на пошту вмикаються в самій формі.
Статус книги в `books.json` змінюється вручну.

## Розробка
```bash
npm install
npm start        # → http://localhost:4200
npm test         # юніт-тести
npm run build    # збірка в dist/books/browser
```

## Публікація
Push у `main` → GitHub Actions збирає й публікує на GitHub Pages.
Одноразово: Settings → Pages → Source → **GitHub Actions**.

## Гілки
- `develop` — розробка й тестування
- `main` — релізи, публікується на GitHub Pages
