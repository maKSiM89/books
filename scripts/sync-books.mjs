#!/usr/bin/env node
// Команда синхронізації: тягне актуальні книги з Apps Script і оновлює кеш data/books.json.
// Запуск: node scripts/sync-books.mjs            (URL береться з assets/js/config.js)
//     або API_URL=https://script.google.com/.../exec node scripts/sync-books.mjs
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
let url = process.env.API_URL;
if (!url) {
  const cfg = await readFile(new URL("assets/js/config.js", root), "utf8");
  url = (cfg.match(/API_URL:\s*"([^"]*)"/) || [])[1];
}
if (!url) {
  console.error("✖ API_URL не задано (assets/js/config.js або змінна середовища).");
  process.exit(1);
}

const res = await fetch(url);
const data = await res.json();
if (!data.ok) { console.error("✖ Помилка API:", data.error); process.exit(1); }

const file = new URL("data/books.json", root);
const old = JSON.parse(await readFile(file, "utf8").catch(() => '{"books":[]}'));
const oldIds = new Set(old.books.map((b) => b.id));
const added = data.books.filter((b) => !oldIds.has(b.id));

await writeFile(file, JSON.stringify({ updated: data.updated, books: data.books }, null, 2) + "\n");
console.log(`✔ Книг: ${data.books.length}. Нових: ${added.length}${added.length ? " → " + added.map((b) => b.title).join(", ") : ""}`);
