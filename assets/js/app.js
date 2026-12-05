(() => {
  "use strict";
  const CFG = window.SITE_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const STATUS = { SALE: "sell", PENDING: "progress", SOLD: "sold" };
  const RESERVED_KEY = "reservedBooks";
  const COVER_COLORS = [["#0B4A85", "#00A0E3"], ["#D23A2E", "#F08A3C"], ["#1E7F5C", "#5CC28F"], ["#5B3FA0", "#9B7BE0"]];

  let books = [];
  let current = null;

  /* ---------- Утиліти ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s ?? "").trim().toLowerCase();
  const num = (v) => { const n = parseFloat(String(v).replace(",", ".").replace(/[^\d.]/g, "")); return isNaN(n) ? 0 : n; };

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
    toast._t = setTimeout(() => t.classList.remove("show"), 6000);
  }

  /* ---------- Дані ---------- */
  async function loadBooks() {
    try {
      const r = await fetch("data/books.json", { cache: "no-store" });
      const data = await r.json();
      return data.books || [];
    } catch (e) {
      const n = $("#data-notice");
      n.textContent = "Не вдалося завантажити список книг. Оновіть сторінку або спробуйте пізніше.";
      n.hidden = false;
      return [];
    }
  }

  /* ---------- Рендер ---------- */
  function mediaHTML(b, i) {
    const [c1, c2] = COVER_COLORS[i % COVER_COLORS.length];
    const photos = Array.isArray(b.photos) ? b.photos.filter(Boolean) : [];
    if (!photos.length) return `<div class="cover" style="--c1:${c1};--c2:${c2}">${esc(b.title)}</div>`;
    const slides = photos.map((p, k) =>
      `<img src="${esc(p)}" alt="${esc(b.title)} — фото ${k + 1}" ${k ? 'loading="lazy"' : ""}>`).join("");
    const nav = photos.length > 1
      ? `<div class="slider__bar">
           <button type="button" class="slider__btn" data-dir="-1" aria-label="Попереднє фото">‹</button>
           <div class="slider__dots">${photos.map((_, k) => `<button type="button" class="slider__dot${k ? "" : " is-active"}" data-go="${k}" aria-label="Фото ${k + 1}"></button>`).join("")}</div>
           <button type="button" class="slider__btn" data-dir="1" aria-label="Наступне фото">›</button>
         </div>`
      : "";
    return `<div class="slider" data-count="${photos.length}"><div class="slider__viewport"><div class="slider__track">${slides}</div></div>${nav}</div>`;
  }

  function cardHTML(b, i) {
    const reserved = norm(b.status) === STATUS.PENDING;
    const meta = [b.pages && `📖 ${esc(b.pages)} с.`, b.date && `📅 ${esc(b.date)}`].filter(Boolean).map((t) => `<span>${t}</span>`).join("");
    return `
      <article class="card${reserved ? " card--reserved" : ""}">
        <div class="card__img">${mediaHTML(b, i)}${reserved ? '<span class="badge">Заброньовано</span>' : ""}</div>
        <div class="card__body">
          <h3 class="card__title">${esc(b.title)}</h3>
          ${b.author ? `<p class="card__author">${esc(b.author)}</p>` : ""}
          <p class="card__meta">${meta}</p>
          <div class="card__foot">
            <span class="price">${esc(num(b.price))} ${esc(CFG.CURRENCY || "грн")}</span>
            ${reserved
              ? '<button class="btn btn--gold" disabled>Заброньовано</button>'
              : `<button class="btn btn--gold" data-buy="${i}">Придбати</button>`}
          </div>
        </div>
      </article>`;
  }

  function render() {
    const q = norm($("#search").value);
    const sort = $("#sort").value;
    // індекс у масиві books використовуємо як ID книги
    let list = books.map((b, i) => ({ b, i })).filter(({ b }) => norm(b.status) !== STATUS.SOLD && norm(b.title).includes(q));
    const cmp = {
      "price-asc": (a, c) => num(a.b.price) - num(c.b.price),
      "price-desc": (a, c) => num(c.b.price) - num(a.b.price),
    }[sort];
    if (cmp) list.sort(cmp);
    list.sort((a, c) => (norm(a.b.status) === STATUS.PENDING) - (norm(c.b.status) === STATUS.PENDING));
    $("#grid").innerHTML = list.map(({ b, i }) => cardHTML(b, i)).join("");
    $("#empty").hidden = list.length > 0;
  }

  /* ---------- Слайдер ---------- */
  function slideTo(slider, idx) {
    const n = +slider.dataset.count;
    idx = (idx + n) % n;
    slider.dataset.idx = idx;
    slider.querySelector(".slider__track").style.transform = `translateX(-${idx * 100}%)`;
    slider.querySelectorAll(".slider__dot").forEach((d, k) => d.classList.toggle("is-active", k === idx));
  }

  function initSliders() {
    const grid = $("#grid");
    grid.addEventListener("click", (e) => {
      const btn = e.target.closest(".slider__dot, .slider__btn");
      if (!btn) return;
      const slider = btn.closest(".slider");
      const cur = +(slider.dataset.idx || 0);
      slideTo(slider, btn.dataset.go !== undefined ? +btn.dataset.go : cur + +btn.dataset.dir);
    });
    // свайп на телефоні
    let x0 = null;
    grid.addEventListener("touchstart", (e) => { x0 = e.target.closest(".slider") ? e.touches[0].clientX : null; }, { passive: true });
    grid.addEventListener("touchend", (e) => {
      const slider = e.target.closest(".slider");
      if (x0 === null || !slider || +slider.dataset.count < 2) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) slideTo(slider, +(slider.dataset.idx || 0) + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  // Після успішного замовлення книга стає «progress» (у цьому браузері; у books.json змінюється вручну)
  function reserve(b) {
    b.status = STATUS.PENDING;
    try {
      const saved = JSON.parse(localStorage.getItem(RESERVED_KEY) || "[]");
      if (!saved.includes(b.title)) localStorage.setItem(RESERVED_KEY, JSON.stringify([...saved, b.title]));
    } catch (e) { /* localStorage недоступний — не страшно */ }
  }

  function applyReserved(list) {
    try {
      const saved = JSON.parse(localStorage.getItem(RESERVED_KEY) || "[]");
      list.forEach((b) => { if (b.status === STATUS.SALE && saved.includes(b.title)) b.status = STATUS.PENDING; });
    } catch (e) { /* ignore */ }
    return list;
  }

  /* ---------- Покупка ---------- */
  const modal = $("#buy-modal");

  function openBuy(i) {
    current = books[i];
    if (!current) return;
    $("#buy-book").textContent = `«${current.title}» — ${num(current.price)} ${CFG.CURRENCY || "грн"}`;
    $("#buy-error").textContent = "";
    $("#name").value = "";
    $("#phone").value = "";
    modal.showModal();
    $("#name").focus();
  }

  async function submitBuy(e) {
    e.preventDefault();
    if (e.submitter && e.submitter.value === "cancel") return modal.close();
    const name = $("#name").value.trim();
    const phone = normalizePhone($("#phone").value);
    if (!name) { $("#buy-error").textContent = "Введіть, будь ласка, ім'я."; return; }
    if (!phone) { $("#buy-error").textContent = "Введіть український номер у форматі +380XXXXXXXXX"; return; }
    const btn = $("#buy-submit");
    btn.disabled = true; btn.textContent = "Надсилаємо…";
    try {
      const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(CFG.ORDER_EMAIL)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: CFG.ORDER_SUBJECT,
          _captcha: "false",
          _template: "table",
          "Ім'я": name,
          "Телефон": phone,
          "Книга": current.title,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || data.success === "false" || data.success === false) throw new Error(data.message || "send");
      reserve(current);
      modal.close();
      render();
      toast("Дякуємо! Замовлення надіслано — організатори вам зателефонують.");
    } catch (err) {
      console.error("Order send failed:", err.message);
      $("#buy-error").textContent = "Не вдалося надіслати. Спробуйте ще раз за хвилину.";
    } finally {
      btn.disabled = false; btn.textContent = "Замовити";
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
    initSliders();
    $("#grid").addEventListener("click", (e) => { const id = e.target.dataset.buy; if (id !== undefined) openBuy(+id); });
    $("#buy-form").addEventListener("submit", submitBuy);
    $("#search").addEventListener("input", render);
    $("#sort").addEventListener("change", render);
    books = applyReserved(await loadBooks());
    render();
  });
})();
