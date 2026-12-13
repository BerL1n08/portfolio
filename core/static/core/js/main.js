(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canAnimate = "IntersectionObserver" in window && !reduce;
  if (canAnimate) document.documentElement.classList.add("anim");

  /* ================= i18n ================= */
  let lang = "uz";
  try { lang = localStorage.getItem("lang") || "uz"; } catch (e) {}
  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.uz[k] || "";

  function applyLang(l, animate) {
    lang = I18N[l] ? l : "uz";
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => {
      const v = t(el.dataset.i18n);
      if (!v) return;
      if (animate && el.hasAttribute("data-scramble")) scramble(el, v);
      else el.textContent = v;
    });
    $$("[data-i18n-html]").forEach((el) => { const v = t(el.dataset.i18nHtml); if (v) el.innerHTML = v; });
    $$(".tr").forEach((el) => { el.textContent = el.dataset[lang] || el.dataset.uz; });
    $$("#lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
    try { localStorage.setItem("lang", lang); } catch (e) {}
  }
  $$("#lang button").forEach((b) => b.addEventListener("click", () => applyLang(b.dataset.lang, true)));

  /* ================= Text scramble ================= */
  const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEFXZ";
  function scramble(el, finalText) {
    if (reduce) { el.textContent = finalText; return; }
    const len = finalText.length;
    let frame = 0;
    clearInterval(el._scr);
    el._scr = setInterval(() => {
      let out = "";
      for (let i = 0; i < len; i++) {
        if (finalText[i] === " " || i < frame / 2) out += finalText[i];
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (++frame / 2 > len) { clearInterval(el._scr); el.textContent = finalText; }
    }, 32);
  }

  /* ================= Page transitions ================= */
  const curtain = $("#curtain");
  function reveal() {
    curtain.classList.remove("prep", "cover");
    curtain.classList.add("leave");
    document.body.classList.add("ready");
    observeAnims();
  }

  /* ================= Scroll-triggered entrance ================= */
  // Deterministic: measure positions on load / scroll / resize (no IntersectionObserver timing issues).
  let pending = null, firstBatch = true, ticking = false;
  function showEl(el, k) {
    if (firstBatch) el.style.setProperty("--base", "250ms");   // first screen keeps designed order (--i)
    else el.style.setProperty("--i", Math.min(k, 5));          // later: stagger within the batch
    el.classList.add("in");
    setTimeout(() => {
      $$("[data-scramble]", el).concat(el.matches("[data-scramble]") ? [el] : [])
        .forEach((s, i) => setTimeout(() => scramble(s, s.textContent), i * 120));
      $$("[data-count]", el).forEach(countUp);
      $$(".skill", el).forEach(fillSkill);
    }, 350);
  }
  function checkAnims() {
    ticking = false;
    if (!pending || !pending.length) return;
    const limit = innerHeight * 0.94, now = [], rest = [];
    pending.forEach((el) => {
      const r = el.getBoundingClientRect();
      (r.top < limit && r.bottom > 0 ? now : rest).push(el);
    });
    now.forEach(showEl);
    if (now.length) firstBatch = false;
    pending = rest;
  }
  const queueCheck = () => { if (!ticking) { ticking = true; requestAnimationFrame(checkAnims); } };
  function observeAnims() {
    if (pending) return;
    pending = $$(".a");
    if (!canAnimate) { pending.forEach(showEl); pending = []; return; }
    checkAnims();
    addEventListener("scroll", queueCheck, { passive: true });
    addEventListener("resize", queueCheck);
  }

  /* ================= Scroll progress + back to top ================= */
  const scrollBar = $("#scrollBar"), toTop = $("#toTop");
  function onScroll() {
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    scrollBar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    toTop.classList.toggle("show", h.scrollTop > 500);
  }
  addEventListener("scroll", onScroll, { passive: true });
  toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
  onScroll();
  function go(url, num) {
    if (reduce) { location.href = url; return; }
    $("#curtainNum").textContent = num || "";
    curtain.classList.remove("leave");
    curtain.classList.add("prep");
    void curtain.offsetWidth; // reflow
    curtain.classList.remove("prep");
    curtain.classList.add("cover");
    setTimeout(() => (location.href = url), 620);
  }
  // Site may live under a sub-path (GitHub Pages): BASE comes from <meta name="base">.
  const BASE = ($('meta[name="base"]') || {}).content || "/";
  const rel = (p) => (p.startsWith(BASE) ? "/" + p.slice(BASE.length) : p);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || a.target === "_blank" || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || rel(url.pathname).startsWith("/admin")) return;
    e.preventDefault();
    const num = { "/": "01", "/projects/": "02", "/about/": "03", "/contact/": "04" }[rel(url.pathname)];
    go(url.href, num);
  });
  // back/forward cache: make sure curtain is open again
  addEventListener("pageshow", (e) => { if (e.persisted) reveal(); });

  // keyboard: ← → between pages
  const order = ["/", "/projects/", "/about/", "/contact/"];
  addEventListener("keydown", (e) => {
    if (/input|textarea/i.test(document.activeElement.tagName)) return;
    const i = order.indexOf(rel(location.pathname));
    if (i < 0) return;
    if (e.key === "ArrowRight") go(BASE + order[(i + 1) % 4].slice(1), String(((i + 1) % 4) + 1).padStart(2, "0"));
    if (e.key === "ArrowLeft") go(BASE + order[(i + 3) % 4].slice(1), String(((i + 3) % 4) + 1).padStart(2, "0"));
  });

  /* ================= Counters ================= */
  function countUp(n) {
    const target = +n.dataset.count, dur = 1400;
    if (reduce) { n.textContent = target; return; }
    let t0;
    const step = (now) => {
      t0 = t0 || now;
      const k = Math.min(1, (now - t0) / dur);
      n.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 300);
  }

  /* ================= Segmented skill bars ================= */
  function fillSkill(s, si) {
    const v = +s.dataset.v, segs = $$(".track i", s);
    const full = Math.floor(v / 10), half = v % 10 >= 5;
    segs.forEach((seg, i) => setTimeout(() => {
      if (i < full) seg.classList.add("lit");
      else if (i === full && half) seg.classList.add("half");
    }, 200 + si * 110 + i * 55));
  }

  /* ================= Mobile menu ================= */
  const burger = $("#burger"), menu = $("#menu");
  const setMenu = (open) => {
    burger.classList.toggle("open", open);
    menu.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
  };
  burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));

  /* ================= Project filters ================= */
  $$(".filters button").forEach((b) => b.addEventListener("click", () => {
    $$(".filters button").forEach((x) => x.classList.toggle("on", x === b));
    const f = b.dataset.filter;
    $$(".pcard").forEach((c) => c.classList.toggle("hide", f !== "all" && c.dataset.kind !== f));
  }));

  /* ================= QR code ================= */
  const qr = $("#qr");
  if (qr && window.QRCode) {
    new QRCode(qr, { text: qr.dataset.url, width: 184, height: 184, colorDark: "#05060f", colorLight: "#c8ff1e", correctLevel: QRCode.CorrectLevel.M });
  }

  /* ================= Contact form -> Django -> Telegram ================= */
  const form = $("#contactForm"), toast = $("#toast");
  let toastTimer;
  function showToast(msg, ok) {
    toast.textContent = msg;
    toast.className = "toast show" + (ok ? "" : " bad");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 4500);
  }
  if (form) {
    const btn = $("#sendBtn");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      let ok = true;
      [["name", 2], ["contact", 3], ["message", 5]].forEach(([k, min]) => {
        const bad = (data[k] || "").trim().length < min;
        form.elements[k].closest(".field").classList.toggle("err", bad);
        if (bad) ok = false;
      });
      if (!ok) return showToast(t("form.invalid"), false);
      // Static site (GitHub Pages) has no server: open Telegram with the message pre-filled.
      if (form.dataset.tg) {
        const L = { uz: ["Salom! Portfoliodan yozyapman.", "✅ Telegram ochildi — xabarni yuboring."],
                    en: ["Hi! Writing from your portfolio.", "✅ Telegram opened — just press Send."],
                    ru: ["Привет! Пишу с портфолио.", "✅ Telegram открыт — отправьте сообщение."] }[lang] || [];
        const text = `${L[0] || ""}

👤 ${data.name}
📞 ${data.contact}

💬 ${data.message}`;
        window.open(`${form.dataset.tg}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
        form.reset();
        return showToast(L[1] || "✅", true);
      }
      btn.classList.add("loading");
      try {
        const res = await fetch("/api/contact/", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRFToken": $('meta[name="csrf-token"]').content },
          body: JSON.stringify(data),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.ok) { form.reset(); showToast(t("form.ok"), true); }
        else if (res.status === 429) showToast(t("form.rate"), false);
        else if (res.status === 400) showToast(t("form.invalid"), false);
        else showToast(t("form.err"), false);
      } catch (err) {
        showToast(t("form.err"), false);
      } finally {
        btn.classList.remove("loading");
      }
    });
    $$(".field input, .field textarea", form).forEach((el) => el.addEventListener("input", () => el.closest(".field").classList.remove("err")));
  }

  /* ================= Boot ================= */
  applyLang(lang, false);
  let booted = false;
  const boot = () => { if (!booted) { booted = true; reveal(); } };
  // wait for fonts (not for slow screenshot images), max 1.2s
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(boot, 120));
  setTimeout(boot, 1200);
})();
