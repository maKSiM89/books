# 📚 Книжковий Миколай

Благодійний книжковий ярмарок на підтримку закарпатських військових.
Організатори: Рух підтримки закарпатських військових та ЗОУНБ ім. Ф. Потушняка.

- Вимоги проєкту: [REQUIREMENTS.md](REQUIREMENTS.md)
- Підключення Google-таблиці: [apps-script/README.md](apps-script/README.md)

## Структура
```
index.html            — сторінка
assets/css/style.css  — стилі (адаптив)
assets/js/config.js   — налаштування: API_URL, банка Monobank
assets/js/app.js      — каталог, бронювання, QR
data/books.json       — кеш / демо-дані
apps-script/Code.gs   — бекенд у Google Apps Script
scripts/sync-books.mjs — команда синхронізації кешу
```

## Локальний перегляд
```bash
python3 -m http.server 8000   # → http://localhost:8000
```

## Синхронізація книг
Сайт сам читає таблицю наживо. Оновити резервний кеш:
```bash
node scripts/sync-books.mjs
```

## Гілки
- `develop` — розробка й тестування
- `main` — релізи, публікується на GitHub Pages
