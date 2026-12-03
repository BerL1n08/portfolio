/* Self-assembling page: colored "agent" cursors fly in, draw a wireframe for every
   [data-b] layer, then type its text or fade it in.
   data-b=""     -> box: wireframe, then fade in
   data-b="t"    -> text: wireframe, then typed letter by letter
   data-b="pop"  -> small element: wireframe, then pops in */
(() => {
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const T = (k) => {
    const d = window.I18N || {};
    const l = html.lang in d ? html.lang : "uz";
    return (d[l] && d[l][k]) || (d.uz && d.uz[k]) || "";
  };

  const COLORS = ["#ff6b6b", "#7cf29a", "#ffd23f", "#4cc3ff", "#ffa94d", "#3ee0c5",
                  "#c792ea", "#ff8fab", "#a3e635", "#f472b6", "#60a5fa", "#fbbf24"];
  const ROLES = ["layout", "copy", "color", "pixels", "type", "motion"];
  const SPEEDS = [1, 2, 4];

  let state = "idle";            // idle | running | paused | done
  let speed = 1, auto = true, sound = false, runId = 0;
  let layers = [], queue = [], built = 0;
  let overlay = null, agents = [], ctl = null, hint = null, startTimer = 0, tourTimer = 0, ac = null;

  /* ---------- timing that respects pause and speed ---------- */
  function sleep(ms, id) {
    return new Promise((res) => {
      let left = ms, last = performance.now();
      const tick = (now) => {
        if (id !== runId) return res(false);
        if (state === "running") left -= (now - last) * speed;
        last = now;
        if (left <= 0) res(true); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------- sound (off by default) ---------- */
  function blip(freq, vol) {
    if (!sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = "triangle";
      o.frequency.value = freq * (0.92 + Math.random() * 0.16);
      g.gain.setValueAtTime(vol || 0.035, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t + 0.08);
    } catch (e) { /* audio unavailable */ }
  }

  /* ---------- geometry ---------- */
  function pos(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
  }
  function sizeOverlay() {
    if (overlay) overlay.style.height = document.documentElement.scrollHeight + "px";
  }

  /* ---------- agents ---------- */
  function makeOverlay() {
    if (overlay) overlay.remove();
    overlay = document.createElement("div");
    overlay.className = "bo";
    overlay.setAttribute("aria-hidden", "true");
    document.body.appendChild(overlay);
    sizeOverlay();
    agents = COLORS.map((c, i) => {
      const el = document.createElement("div");
      el.className = "ag";
      el.innerHTML =
        `<svg viewBox="0 0 24 24"><path d="M4 2.5 20 12l-7.2 1.7L9.3 21z" fill="${c}" stroke="#0a0a0b" stroke-width="1.6" stroke-linejoin="round"/></svg>` +
        (i < ROLES.length ? `<em style="background:${c}">${ROLES[i]}</em>` : "");
      overlay.appendChild(el);
      return { el, x: 0, y: 0 };
    });
  }
  function move(a, x, y, dur) {
    a.x = x; a.y = y;
    a.el.style.transitionDuration = Math.round(dur / speed) + "ms";
    a.el.style.transform = `translate(${x}px, ${y}px)`;
  }
  function cluster() {
    const cx = innerWidth / 2 - 30, cy = scrollY + innerHeight * 0.45;
    agents.forEach((a, i) => {
      const ang = i * 2.4, r = 10 + (i % 4) * 9;
      a.el.classList.remove("gone");
      move(a, cx + Math.cos(ang) * r * 1.6, cy + Math.sin(ang) * r, 0);
    });
  }

  /* ---------- layers ---------- */
  function collect() {
    const els = [...document.querySelectorAll("[data-b]")];
    const map = new Map();
    layers = els.map((el, i) => {
      const l = { el, i, kind: el.dataset.b || "box" };
      map.set(el, l);
      return l;
    });
    layers.forEach((l) => {
      let p = l.el.parentElement;
      while (p && !map.has(p)) p = p.parentElement;
      l.parent = p ? map.get(p) : null;
    });
  }
  function resetLayer(l) {
    if (l.typing && l.html != null) l.el.innerHTML = l.html;
    l.typing = false; l.started = false; l.done = false;
    l.el.classList.remove("bv");
    l.revealed = new Promise((r) => (l.res = r));
  }
  function finish(l) {
    if (l.done) return;
    if (l.typing) { l.el.innerHTML = l.html; l.typing = false; }
    l.el.classList.add("bv");
    l.done = true; l.started = true;
    built++;
    l.res();
    l.el.dispatchEvent(new CustomEvent("b:reveal", { bubbles: true }));
  }

  async function typeText(l, id) {
    const el = l.el;
    l.html = el.innerHTML;
    const text = el.textContent;
    el.innerHTML = '<span class="b-typed"></span><span class="b-caret"></span><span class="b-rest"></span>';
    const typed = el.firstChild, rest = el.lastChild;
    rest.textContent = text;
    l.typing = true;
    el.classList.add("bv");
    const total = Math.max(300, Math.min(1500, text.length * 30));
    const steps = Math.max(1, Math.min(text.length, Math.round(total / 32)));
    for (let s = 1; s <= steps; s++) {
      const n = Math.round((text.length * s) / steps);
      typed.textContent = text.slice(0, n);
      rest.textContent = text.slice(n);
      if (s % 2) blip(1700, 0.012);
      if (!(await sleep(total / steps, id))) return;
    }
    finish(l);
  }

  async function buildLayer(a, l, id) {
    const p = pos(l.el);
    if (p.w < 1 && p.h < 1) { finish(l); return; }

    // 1. fly to the top-left corner
    const fly = Math.min(1100, 340 + Math.hypot(p.x - a.x, p.y - a.y) * 0.5);
    move(a, p.x, p.y, fly);
    if (!(await sleep(fly, id))) return;

    // 2. drag out a wireframe with its size label
    const wf = document.createElement("div");
    wf.className = "wf";
    wf.style.cssText = `left:${p.x}px;top:${p.y}px;width:0;height:0;transition-duration:${Math.round(560 / speed)}ms`;
    wf.innerHTML = `<i></i><i></i><i></i><i></i><span>${Math.round(p.w)} × ${Math.round(p.h)}</span>`;
    overlay.appendChild(wf);
    void wf.offsetWidth;
    wf.style.width = p.w + "px";
    wf.style.height = p.h + "px";
    move(a, p.x + p.w, p.y + p.h, 560);
    blip(520);
    if (!(await sleep(600, id))) { wf.remove(); return; }

    // 3. wait for the parent layer, then fill in
    if (l.parent && !l.parent.done) await l.parent.revealed;
    if (id !== runId) { wf.remove(); return; }
    if (l.kind === "t") {
      move(a, p.x + 4, p.y + Math.min(p.h, 40) * 0.6, 220);
      await typeText(l, id);
    } else {
      move(a, p.x + p.w * 0.5, p.y + p.h * 0.5, 240);
      if (!(await sleep(160, id))) { wf.remove(); return; }
      finish(l);
      blip(880, 0.025);
    }
    wf.classList.add("out");
    setTimeout(() => wf.remove(), 400);
    progress();
  }

  async function worker(a, id) {
    await sleep(Math.random() * 300, id);
    while (id === runId) {
      const i = queue.findIndex((l) => !l.parent || l.parent.started);
      if (i < 0) {
        if (!queue.length) break;
        if (!(await sleep(60, id))) return;
        continue;
      }
      const l = queue.splice(i, 1)[0];
      l.started = true;
      l.agent = a;
      await buildLayer(a, l, id);
    }
    // park somewhere out of the way
    if (id === runId) move(a, innerWidth * (0.1 + Math.random() * 0.8), scrollY + innerHeight * (0.75 + Math.random() * 0.15), 700);
  }

  /* ---------- auto-follow ("touring") ---------- */
  function tour() {
    clearInterval(tourTimer);
    tourTimer = setInterval(() => {
      if (state !== "running" || !auto) return;
      const active = layers.filter((l) => l.started && !l.done);
      if (!active.length) return;
      const y = Math.min(...active.map((l) => pos(l.el).y));
      const target = Math.max(0, y - innerHeight * 0.22);
      if (Math.abs(scrollY - target) > innerHeight * 0.3) scrollTo({ top: target, behavior: "smooth" });
    }, 450);
  }
  function userScrolled() {
    if (state === "running" && auto) { auto = false; syncCtl(); }
  }

  /* ---------- control bar ---------- */
  const ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>',
    skip: '<svg viewBox="0 0 24 24"><path d="M4 5v14l9-7zM13 5v14l9-7z"/></svg>',
    rep: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 7.7 10h-2.1A6 6 0 1 1 12 6c1.7 0 3.1.7 4.2 1.8L13 11h7V4l-2.4 2.4A8 8 0 0 0 12 4z"/></svg>',
    snd: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 0 1 0 7l-1.2-1.2a3.3 3.3 0 0 0 0-4.6zM18.6 6a8.6 8.6 0 0 1 0 12l-1.2-1.2a6.9 6.9 0 0 0 0-9.6z"/></svg>',
  };
  function buildCtl() {
    ctl = document.createElement("div");
    ctl.className = "ctl";
    ctl.innerHTML =
      `<span class="ctl-dots">${COLORS.slice(0, 5).map((c) => `<i style="background:${c}"></i>`).join("")}</span>` +
      `<span class="ctl-cnt"><b>${COLORS.length}</b> <span data-k="b.agents"></span></span>` +
      `<span class="ctl-lay"><b class="ctl-n">0</b> / ${layers.length} <span data-k="b.layers"></span></span>` +
      `<span class="ctl-bar"><i></i></span>` +
      `<span class="ctl-st"></span>` +
      `<button class="ctl-play" data-t="b.building"></button>` +
      `<button class="ctl-auto" data-t="b.auto">Auto</button>` +
      `<button class="ctl-spd" data-t="b.speed">1x</button>` +
      `<button class="ctl-snd" data-t="b.sound">${ICON.snd}</button>` +
      `<button class="ctl-skip" data-t="b.skip">${ICON.skip}</button>` +
      `<button class="ctl-rep" data-t="b.replay">${ICON.rep}</button>`;
    document.body.appendChild(ctl);
    $(".ctl-play", ctl).onclick = () => (state === "idle" ? start() : togglePause());
    $(".ctl-auto", ctl).onclick = () => { auto = !auto; syncCtl(); };
    $(".ctl-spd", ctl).onclick = () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; syncCtl(); };
    $(".ctl-snd", ctl).onclick = () => { sound = !sound; syncCtl(); blip(660); };
    $(".ctl-skip", ctl).onclick = () => skip();
    $(".ctl-rep", ctl).onclick = () => replay();
  }
  function syncCtl() {
    if (!ctl) return;
    ctl.querySelectorAll("[data-k]").forEach((e) => (e.textContent = T(e.dataset.k)));
    ctl.querySelectorAll("[data-t]").forEach((e) => { e.title = T(e.dataset.t); e.setAttribute("aria-label", e.title); });
    const st = { idle: "b.ready", running: auto ? "b.touring" : "b.building", paused: "b.paused", done: "b.done" }[state];
    $(".ctl-st", ctl).textContent = T(st);
    $(".ctl-play", ctl).innerHTML = state === "running" ? ICON.pause : ICON.play;
    $(".ctl-auto", ctl).classList.toggle("on", auto);
    $(".ctl-spd", ctl).textContent = speed + "x";
    $(".ctl-snd", ctl).classList.toggle("on", sound);
    ctl.classList.toggle("mini", state === "done");
    if (hint) {
      hint.innerHTML = `<span class="key">${T("b.hint")}</span><span class="tap">${T("b.tap")}</span>`;
    }
    progress();
  }
  function progress() {
    if (!ctl) return;
    $(".ctl-n", ctl).textContent = built;
    $(".ctl-bar i", ctl).style.width = (layers.length ? (built / layers.length) * 100 : 0) + "%";
  }

  /* ---------- lifecycle ---------- */
  function intro() {
    history.scrollRestoration = "manual";
    scrollTo(0, 0);
    makeOverlay();
    cluster();
    hint = document.createElement("div");
    hint.className = "b-hint";
    document.body.appendChild(hint);
    syncCtl();
    startTimer = setTimeout(start, 4500);
  }

  async function start() {
    if (state !== "idle") return;
    clearTimeout(startTimer);
    if (hint) { hint.classList.add("out"); setTimeout(() => hint && hint.remove(), 500); hint = null; }
    try { await document.fonts.ready; } catch (e) { /* no font API */ }
    if (window.fitGiant) window.fitGiant();
    state = "running";
    const id = ++runId;
    built = layers.filter((l) => l.done).length;
    queue = layers.filter((l) => !l.done);
    sizeOverlay();
    syncCtl();
    tour();
    await Promise.all(agents.map((a) => worker(a, id)));
    if (id === runId) done();
  }

  function togglePause() {
    if (state === "running") state = "paused";
    else if (state === "paused") state = "running";
    syncCtl();
  }

  function done() {
    state = "done";
    clearInterval(tourTimer);
    agents.forEach((a, i) => {
      const side = i % 2 ? innerWidth + 60 : -60;
      setTimeout(() => {
        move(a, side, a.y + (Math.random() - 0.5) * 200, 900);
        a.el.classList.add("gone");
      }, i * 40);
    });
    setTimeout(() => { if (state === "done" && overlay) { overlay.remove(); overlay = null; } }, 1600);
    html.classList.remove("will-build", "b-instant");
    try { sessionStorage.setItem("built", "1"); } catch (e) { /* storage blocked */ }
    syncCtl();
  }

  function skip() {
    if (state === "done") return;
    clearTimeout(startTimer);
    if (hint) { hint.remove(); hint = null; }
    runId++;
    html.classList.add("b-instant");
    layers.forEach(finish);
    if (overlay) overlay.querySelectorAll(".wf").forEach((w) => w.remove());
    done();
  }

  function replay() {
    runId++;
    clearTimeout(startTimer);
    html.classList.remove("b-instant");
    html.classList.add("will-build");
    layers.forEach(resetLayer);
    built = 0;
    state = "idle";
    auto = true;
    scrollTo({ top: 0, behavior: "instant" });
    makeOverlay();
    cluster();
    syncCtl();
    setTimeout(start, 350);
  }

  /* ---------- input ---------- */
  function typing(e) {
    const t = e.target;
    return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  }
  addEventListener("keydown", (e) => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" && state !== "done") {
      e.preventDefault();
      state === "idle" ? start() : togglePause();
    } else if (e.key === "r" || e.key === "R") {
      replay();
    } else if ((e.key === "s" || e.key === "S") && state !== "done") {
      skip();
    } else if (/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.key)) {
      userScrolled();
    }
  });
  addEventListener("wheel", userScrolled, { passive: true });
  addEventListener("touchmove", userScrolled, { passive: true });
  addEventListener("pointerdown", (e) => {
    if (state !== "idle" || (ctl && ctl.contains(e.target))) return;
    if (e.target.closest && e.target.closest("button, a, input, textarea, label")) return;
    start();
  });
  addEventListener("resize", sizeOverlay);

  /* ---------- boot ---------- */
  function boot() {
    collect();
    layers.forEach(resetLayer);
    buildCtl();
    if (html.classList.contains("will-build")) intro();
    else { layers.forEach((l) => { l.done = true; l.started = true; l.res(); }); built = layers.length; state = "done"; syncCtl(); }
  }

  window.Builder = {
    skip,
    replay,
    relabel: syncCtl,
    get state() { return state; },
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
