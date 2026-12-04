(() => {
  "use strict";
  const CFG = window.SITE_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const STATUS = { SALE: "продаж", PENDING: "в обробці", PAID: "сплачено" };
  const COVER_COLORS = [["#0B4A85", "#00A0E3"], ["#D23A2E", "#F08A3C"], ["#1E7F5C", "#5CC28F"], ["#5B3FA0", "#9B7BE0"], ["#B8860B", "#FFD24A"]];

  let books = [];
  let current = null;

  /* ---------- Утиліти ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s ?? "").trim().toLowerCase();
  const num = (v) => { const n = parseFloat(String(v).replace(",", ".").replace(/[^\d.]/g, "")); return isNaN(n) ? 0 : n; };

  // Посилання Google Drive → пряме посилання на зображення
  function driveImage(url) {
    if (!url) return "";
    const m = String(url).match(/\/d\/([\w-]{10,})/) || String(url).match(/[?&]id=([\w-]{10,})/);
    return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w600` : url;
  }

  // +380XXXXXXXXX або null
  function normalizePhone(raw) {
    let d = String(raw).replace(/\D/g, "");
    if (d.startsWith("0") && d.length === 10) d = "38" + d;
    if (d.startsWith("80") && d.length === 11) d = "3" + d;
    return /^380\d{9}$/.test(d) ? "+" + d : null;
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 4500);
  }

  /* ---------- Дані ---------- */
  async function loadBooks() {
    const notice = $("#data-notice");
    try {
      if (!CFG.API_URL) throw new Error("no-api");
      const r = await fetch(CFG.API_URL, { cache: "no-store" });
      const data = await r.json();
      if (!data.ok) throw new Error(data.error || "api");
      return data.books;
    } catch (e) {
      const r = await fetch("data/books.json", { cache: "no-store" });
      const data = await r.json();
      if (e.message === "no-api") {
        notice.textContent = "Демо-режим: показано тестові книги. Після підключення Google-таблиці тут з'являться справжні.";
      } else {
        notice.textContent = "Не вдалося отримати актуальний список, показано збережену копію.";
      }
      notice.hidden = false;
      return data.books || [];
    }
  }

  /* ---------- Рендер ---------- */
  function cardHTML(b, i) {
    const st = norm(b.status);
    const reserved = st === STATUS.PENDING;
    const img = driveImage(b.photo);
    const [c1, c2] = COVER_COLORS[i % COVER_COLORS.length];
    const media = img
      ? `<img src="${esc(img)}" alt="Обкладинка: ${esc(b.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'cover',style:'--c1:${c1};--c2:${c2}',textContent:this.alt.replace('Обкладинка: ','')}))">`
      : `<div class="cover" style="--c1:${c1};--c2:${c2}">${esc(b.title)}</div>`;
    const meta = [b.pages && `📖 ${esc(b.pages)} с.`, b.year && `📅 ${esc(b.year)}`].filter(Boolean).join("</span><span>");
    return `
      <article class="card${reserved ? " card--reserved" : ""}">
        <div class="card__img">${media}${reserved ? '<span class="badge">Заброньовано</span>' : ""}</div>
        <div class="card__body">
          <h3 class="card__title">${esc(b.title)}</h3>
          ${b.author ? `<p class="card__author">${esc(b.author)}</p>` : ""}
          <p class="card__meta"><span>${meta}</span></p>
          <div class="card__foot">
            <span class="price">${esc(num(b.price))} ${esc(CFG.CURRENCY || "грн")}</span>
            ${reserved
              ? '<button class="btn btn--gold" disabled>Заброньовано</button>'
              : `<button class="btn btn--gold" data-buy="${esc(b.id)}">Придбати</button>`}
          </div>
        </div>
      </article>`;
  }

  function render() {
    const q = norm($("#search").value);
    const sort = $("#sort").value;
    let list = books.filter((b) => norm(b.status) !== STATUS.PAID && (norm(b.title) + " " + norm(b.author)).includes(q));
    const cmp = {
      "price-asc": (a, b) => num(a.price) - num(b.price),
      "price-desc": (a, b) => num(b.price) - num(a.price),
      "year-desc": (a, b) => num(b.year) - num(a.year),
    }[sort];
    if (cmp) list = [...list].sort(cmp);
    // Доступні — спершу
    list = [...list].sort((a, b) => (norm(a.status) === STATUS.PENDING) - (norm(b.status) === STATUS.PENDING));
    $("#grid").innerHTML = list.map(cardHTML).join("");
    $("#empty").hidden = list.length > 0;
  }

  /* ---------- Покупка ---------- */
  const modal = $("#buy-modal");

  function openBuy(id) {
    current = books.find((b) => String(b.id) === String(id));
    if (!current) return;
    $("#buy-book").textContent = `«${current.title}» — ${num(current.price)} ${CFG.CURRENCY || "грн"}`;
    $("#phone-error").textContent = "";
    $("#phone").value = "";
    modal.showModal();
    $("#phone").focus();
  }

  async function submitBuy(e) {
    e.preventDefault();
    if (e.submitter && e.submitter.value === "cancel") return modal.close();
    const phone = normalizePhone($("#phone").value);
    if (!phone) { $("#phone-error").textContent = "Введіть український номер у форматі +380XXXXXXXXX"; return; }
    const btn = $("#buy-submit");
    btn.disabled = true; btn.textContent = "Надсилаємо…";
    try {
      if (CFG.API_URL) {
        const r = await fetch(CFG.API_URL, { method: "POST", body: JSON.stringify({ action: "reserve", id: current.id, phone }) });
        const data = await r.json();
        if (!data.ok) throw new Error(data.error || "Помилка");
      }
      current.status = "В Обробці";
      modal.close();
      render();
      toast(CFG.API_URL ? "Дякуємо! Книгу заброньовано — організатори вам зателефонують." : "Демо-режим: бронювання не надіслано в таблицю.");
    } catch (err) {
      $("#phone-error").textContent = err.message === "already_reserved"
        ? "На жаль, цю книгу щойно забронювали. Оберіть іншу 💛"
        : "Не вдалося надіслати. Спробуйте ще раз за хвилину.";
      if (err.message === "already_reserved") { current.status = "В Обробці"; render(); }
    } finally {
      btn.disabled = false; btn.textContent = "Забронювати";
    }
  }

  /* ---------- Monobank QR ---------- */
  function renderQR() {
    const url = CFG.MONO_JAR_URL;
    $("#jar-link").href = url;
    $("#jar-title").textContent = CFG.MONO_JAR_TITLE || "";
    if (typeof qrcode !== "function") return;
    const qr = qrcode(0, "M");
    qr.addData(url);
    qr.make();
    $("#qr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }

  /* ---------- Меню ---------- */
  function initNav() {
    const burger = $(".burger"), nav = $("#nav");
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open);
    });
    nav.addEventListener("click", (e) => {
      if (e.target.tagName === "A") { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
    });
  }

  /* ---------- Старт ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    $("#year").textContent = new Date().getFullYear();
    initNav();
    renderQR();
    $("#grid").addEventListener("click", (e) => { const id = e.target.dataset.buy; if (id) openBuy(id); });
    $("#buy-form").addEventListener("submit", submitBuy);
    $("#search").addEventListener("input", render);
    $("#sort").addEventListener("change", render);
    books = await loadBooks();
    render();
  });
})();
