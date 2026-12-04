/**
 * Книжковий Миколай — бекенд на Google Apps Script.
 * Вставляється в таблицю: Розширення → Apps Script. Інструкція — apps-script/README.md
 *
 * GET  → { ok, books: [...] }  (без телефонів покупців)
 * POST → { action: "reserve", id, phone } → пише телефон, ставить статус «В Обробці»
 */

// Назви колонок (регістр і пробіли не важливі). Можна додати свої варіанти.
const COLUMNS = {
  id:     ['id', 'код', '№', 'номер'],
  title:  ['назва', 'назва книги', 'підпис'],
  author: ['автор'],
  photo:  ['фото', 'посилання на фото', 'фото посилання', 'обкладинка'],
  price:  ['ціна', 'вартість'],
  pages:  ['кількість сторінок', 'сторінок', 'сторінки'],
  year:   ['рік випуску', 'рік', 'рік видання'],
  status: ['статус'],
  phone:  ['телефон покупця', 'телефон'],
};
const SHEET_NAME = '';           // порожньо = перший аркуш
const STATUS_SALE = 'Продаж';
const STATUS_PENDING = 'В Обробці';
const STATUS_PAID = 'Сплачено';

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
}

function colMap_(headers) {
  const h = headers.map(v => String(v).trim().toLowerCase());
  const map = {};
  Object.keys(COLUMNS).forEach(k => {
    map[k] = h.findIndex(x => COLUMNS[k].indexOf(x) !== -1);
  });
  return map;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function same_(a, b) { return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }

function readBooks_() {
  const values = sheet_().getDataRange().getValues();
  const map = colMap_(values[0]);
  const get = (row, k) => (map[k] >= 0 ? row[map[k]] : '');
  const books = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const title = get(row, 'title');
    if (!title) continue;
    const status = get(row, 'status') || STATUS_SALE;
    if (same_(status, STATUS_PAID)) continue;           // продані не показуємо
    books.push({
      id: String(get(row, 'id') || r + 1),              // немає колонки ID → номер рядка
      title: String(title),
      author: String(get(row, 'author') || ''),
      photo: String(get(row, 'photo') || ''),
      price: get(row, 'price'),
      pages: get(row, 'pages'),
      year: get(row, 'year'),
      status: String(status),
    });
  }
  return books;
}

function doGet() {
  try {
    return json_({ ok: true, updated: new Date().toISOString(), books: readBooks_() });
  } catch (e) {
    return json_({ ok: false, error: String(e) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action !== 'reserve') return json_({ ok: false, error: 'bad_action' });

    const phone = String(body.phone || '').replace(/[^\d+]/g, '');
    if (!/^\+380\d{9}$/.test(phone)) return json_({ ok: false, error: 'bad_phone' });

    const sh = sheet_();
    const values = sh.getDataRange().getValues();
    const map = colMap_(values[0]);
    if (map.status < 0 || map.phone < 0) return json_({ ok: false, error: 'no_columns' });

    for (let r = 1; r < values.length; r++) {
      const id = map.id >= 0 && values[r][map.id] !== '' ? String(values[r][map.id]) : String(r + 1);
      if (id !== String(body.id)) continue;
      const status = values[r][map.status] || STATUS_SALE;
      if (!same_(status, STATUS_SALE)) return json_({ ok: false, error: 'already_reserved' });
      // '+380… зберігаємо як текст, щоб таблиця не з'їла плюс
      sh.getRange(r + 1, map.phone + 1).setValue("'" + phone);
      sh.getRange(r + 1, map.status + 1).setValue(STATUS_PENDING);
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'not_found' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
