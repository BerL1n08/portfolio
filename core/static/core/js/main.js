(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
  };

  /* ================= Giant outlined word: fit to the row width ================= */
  const giant = $("#giant");
  function fitGiant() {
    if (!giant) return;
    const box = giant.parentElement;
    giant.style.fontSize = "100px";
    const w = giant.scrollWidth;
    if (w) giant.style.fontSize = Math.min(400, (box.clientWidth / w) * 100 * 0.995) + "px";
  }
  window.fitGiant = fitGiant;
  addEventListener("resize", fitGiant);
  fitGiant();
  if (document.fonts) document.fonts.ready.then(fitGiant);

  /* ================= i18n ================= */
  let lang = store.get("lang") || "uz";
  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.uz[k] || "";

  function applyLang(l) {
    lang = I18N[l] ? l : "uz";
    html.lang = lang;
    $$("[data-i18n]").forEach((el) => { const v = t(el.dataset.i18n); if (v) el.textContent = v; });
    $$("[data-i18n-html]").forEach((el) => { const v = t(el.dataset.i18nHtml); if (v) el.innerHTML = v; });
    $$(".trd").forEach((el) => { el.textContent = el.dataset[lang] || el.dataset.uz; });
    $$("#lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
    store.set("lang", lang);
    fitGiant();
    if (window.Builder) window.Builder.relabel();
  }
  $$("#lang button").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    // Text is being typed from the current language, so finish the build first.
    if (window.Builder && window.Builder.state !== "done" && window.Builder.state !== "idle") window.Builder.skip();
    applyLang(b.dataset.lang);
  }));

  /* ================= Accent color swatches ================= */
  const swatches = $$("#swatches button");
  function setAccent(c, save) {
    html.style.setProperty("--accent", c);
    swatches.forEach((b) => b.classList.toggle("on", b.dataset.c === c));
    if (save) store.set("accent", c);
  }
  swatches.forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); setAccent(b.dataset.c, true); }));
  setAccent(store.get("accent") || swatches[0]?.dataset.c || "#ffd60a", false);

  /* ================= Mobile menu ================= */
  const burger = $("#burger"), nav = $("#nav");
  const setMenu = (open) => { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); };
  burger.addEventListener("click", (e) => { e.stopPropagation(); setMenu(!nav.classList.contains("open")); });
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));

  /* ================= Count-up numbers ================= */
  function countUp(el) {
    const end = parseInt(el.dataset.count, 10) || 0;
    const t0 = performance.now(), dur = 1100, token = (el._tok = Symbol());
    const step = (now) => {
      if (el._tok !== token) return;
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  document.addEventListener("b:reveal", (e) => {
    const el = e.target;
    (el.matches("[data-count]") ? [el] : $$("[data-count]", el)).forEach(countUp);
  });
  if (!html.classList.contains("will-build") && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { countUp(en.target); io.unobserve(en.target); }
    }), { threshold: 0.6 });
    $$("[data-count]").forEach((el) => io.observe(el));
  }

  /* ================= Project filters ================= */
  $$("#filters button").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    $$("#filters button").forEach((x) => x.classList.toggle("on", x === b));
    const f = b.dataset.f;
    $$(".card").forEach((c) => c.classList.toggle("hide", f !== "all" && c.dataset.kind !== f));
  }));

  /* ================= Toast ================= */
  const toast = $("#toast");
  let toastTimer;
  function showToast(msg, ok) {
    toast.textContent = msg;
    toast.className = "toast show" + (ok ? "" : " bad");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 4500);
  }

  /* ================= Contact form -> /api/contact/ -> Telegram ================= */
  const form = $("#contactForm");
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

  applyLang(lang);
})();
