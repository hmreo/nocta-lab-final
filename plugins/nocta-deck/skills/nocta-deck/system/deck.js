/* ==========================================================================
   NOCTA Deck System — deck.js
   슬라이드 엔진: 화면 맞춤 · 키보드/스와이프 이동 · 단계 등장 · 모션 순차 · 마우스 반응
   사용: <script src="deck-system/deck.js" defer></script>

   키:  → / Space / PageDown  다음 단계·슬라이드      ← / PageUp  이전
        Home / End  처음·끝    F  전체화면    T  테마 전환    P  진행 표시 숨김
   이벤트: 각 .slide 에 "slide:enter" / "slide:leave" (컴포넌트가 이걸 듣고 재생)
   ========================================================================== */
(() => {
  const W = 1920, H = 1080;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const deck = document.querySelector(".deck") || document.body;
  const slides = [...deck.querySelectorAll(":scope > .slide, :scope > section.slide")];
  if (!slides.length) return;

  /* ── 준비: slide-body 감싸기, 배경은 바깥에 ── */
  slides.forEach((s, i) => {
    if (!s.querySelector(":scope > .slide-body")) {
      const body = document.createElement("div");
      body.className = "slide-body";
      [...s.childNodes].forEach(n => {
        if (n.nodeType === 1 && /(^|\s)bg-/.test(n.className)) return; // 배경 레이어는 그대로
        body.appendChild(n);
      });
      s.appendChild(body);
    }
    s.dataset.index = i;
    s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", `${i + 1} / ${slides.length}`);
    splitText(s);
    s.querySelectorAll("[data-step]:not([data-anim])").forEach(el => el.dataset.anim = "fade-up");
  });

  /* ── data-split: 단어/글자 단위로 쪼개 순차 등장 ── */
  function splitText(root) {
    root.querySelectorAll("[data-split]").forEach(el => {
      if (el.dataset.splitDone) return;
      const mode = el.dataset.split === "chars" ? "chars" : "words";
      const anim = el.dataset.anim || "fade-up";
      const spring = el.dataset.spring;
      const text = el.textContent;
      el.setAttribute("aria-label", text);
      el.textContent = "";
      const parts = mode === "chars" ? [...text] : text.split(/(\s+)/);
      parts.forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) { el.appendChild(document.createTextNode(p)); return; }
        const sp = document.createElement("span");
        sp.className = "split-unit"; sp.textContent = p; sp.dataset.anim = anim;
        sp.setAttribute("aria-hidden", "true");
        if (spring) sp.dataset.spring = spring;
        sp.dataset.unit = "";
        el.appendChild(sp);
      });
      el.removeAttribute("data-anim");
      el.dataset.splitDone = "1";
    });
  }

  /* ── 크롬 ── */
  const progress = Object.assign(document.createElement("div"), { className: "deck-progress" });
  const count = Object.assign(document.createElement("div"), { className: "deck-count" });
  document.body.append(progress, count);

  /* ── 화면 맞춤 ── */
  function fit() {
    const s = Math.min(innerWidth / W, innerHeight / H);
    document.documentElement.style.setProperty("--deck-scale", s.toFixed(5));
  }
  addEventListener("resize", fit); fit();

  /* ── <ds-lens> 굴절 띠 안의 복제본은 원본 상태를 그대로 따라가게 ── */
  const isClone = el => !!el.closest(".dl-strip");
  function mirror(slide) {
    slide.querySelectorAll("ds-lens").forEach(l => {
      const o = [...l.querySelectorAll(":scope > .dl-main [data-anim], :scope > .dl-main [data-step]")];
      l.querySelectorAll(":scope > .dl-strip").forEach(s =>
        [...s.querySelectorAll("[data-anim], [data-step]")].forEach((c, i) => {
          if (!o[i]) return;
          c.style.setProperty("--anim-delay", o[i].style.getPropertyValue("--anim-delay"));
          c.classList.toggle("is-shown", o[i].classList.contains("is-shown"));
        }));
    });
  }

  document.addEventListener("ds-lens:built", e => { const s = e.target.closest(".slide"); if (s) mirror(s); });

  /* ── 모션 순차 지연 계산 ── */
  function schedule(slide) {
    const stagger = parseFloat(getComputedStyle(slide).getPropertyValue("--stagger")) || 70;
    let i = 0;
    slide.querySelectorAll("[data-anim]").forEach(el => {
      if (isClone(el)) return;
      if (el.closest("[data-step]") && !el.hasAttribute("data-step") && !el.hasAttribute("data-unit")) return;
      if (el.hasAttribute("data-step")) { el.style.setProperty("--anim-delay", (el.dataset.delay || 0) + "ms"); return; }
      const inStep = el.closest("[data-step]");
      if (inStep) return;
      const unitStagger = el.hasAttribute("data-unit") ? 0.55 : 1;
      const d = el.dataset.delay != null ? +el.dataset.delay : 180 + i * stagger * unitStagger;
      el.style.setProperty("--anim-delay", d + "ms");
      i++;
    });
    mirror(slide);
  }
  function scheduleStep(step) {
    const stagger = 45; let i = 0;
    step.querySelectorAll("[data-unit]").forEach(u => u.style.setProperty("--anim-delay", (i++ * stagger) + "ms"));
  }

  /* ── 이동 ── */
  let cur = -1;
  const steps = s => [...s.querySelectorAll("[data-step]")].filter(x => !isClone(x)).sort((a, b) => (+a.dataset.step || 0) - (+b.dataset.step || 0));
  const shown = s => steps(s).filter(x => x.classList.contains("is-shown"));

  function go(n, { dir = n > cur ? 1 : -1, revealAll = false } = {}) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === cur) return;
    const prev = slides[cur];
    const next = slides[n];
    if (prev) {
      prev.classList.remove("is-active");
      prev.classList.add("is-leaving");
      setTimeout(() => prev.classList.remove("is-leaving"), 320);
      prev.dispatchEvent(new CustomEvent("slide:leave", { bubbles: true }));
    }
    next.classList.remove("from-next", "from-prev", "is-leaving");
    next.classList.add(dir > 0 ? "from-next" : "from-prev");
    steps(next).forEach(x => x.classList.toggle("is-shown", revealAll));
    schedule(next);
    void next.offsetWidth;                // 시작 상태를 먼저 그린 뒤 전환
    next.classList.add("is-active");
    cur = n;
    history.replaceState(null, "", "#" + (n + 1));
    document.documentElement.style.setProperty("--deck-progress", slides.length > 1 ? n / (slides.length - 1) : 1);
    count.textContent = `${String(n + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    next.dispatchEvent(new CustomEvent("slide:enter", { bubbles: true, detail: { index: n } }));
  }
  function next() {
    const s = slides[cur];
    const hidden = steps(s).find(x => !x.classList.contains("is-shown"));
    if (hidden) {
      const group = steps(s).filter(x => x.dataset.step === hidden.dataset.step && hidden.dataset.step !== "");
      (group.length ? group : [hidden]).forEach(x => { scheduleStep(x); x.classList.add("is-shown"); });
      mirror(s);
      s.dispatchEvent(new CustomEvent("slide:step", { bubbles: true, detail: { step: hidden } }));
      return;
    }
    go(cur + 1, { dir: 1 });
  }
  function prev() {
    const s = slides[cur];
    const sh = shown(s);
    if (sh.length) {
      const last = sh[sh.length - 1];
      sh.filter(x => x.dataset.step === last.dataset.step && last.dataset.step !== "").concat(last)
        .forEach(x => x.classList.remove("is-shown"));
      mirror(s);
      return;
    }
    go(cur - 1, { dir: -1, revealAll: true });
  }

  /* ── 입력 ── */
  addEventListener("keydown", e => {
    if (e.target.closest("input, textarea, [contenteditable]")) return;
    const k = e.key;
    if (["ArrowRight", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1, { revealAll: true });
    else if (k === "f" || k === "F") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (k === "t" || k === "T") {
      const root = document.documentElement;
      root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    }
    else if (k === "p" || k === "P") document.body.classList.toggle("is-presenting");
  });
  let tx = null;
  addEventListener("touchstart", e => { tx = e.touches[0].clientX; }, { passive: true });
  addEventListener("touchend", e => {
    if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) dx < 0 ? next() : prev();
  });

  /* ── 마우스 반응: data-tilt="최대각도" · data-magnet="끌림px" ── */
  if (!reduce) {
    document.addEventListener("pointermove", e => {
      const t = e.target.closest?.("[data-tilt]");
      if (t) {
        const r = t.getBoundingClientRect();
        const max = +t.dataset.tilt || 10;
        const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        t.style.transform = `perspective(1400px) rotateY(${px * max * 2}deg) rotateX(${-py * max * 2}deg) translateZ(0)`;
      }
      document.querySelectorAll(".slide.is-active [data-magnet]").forEach(m => {
        const r = m.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = e.clientX - cx, dy = e.clientY - cy;
        const reach = Math.max(r.width, r.height) * 1.2;
        const dist = Math.hypot(dx, dy);
        const pull = +m.dataset.magnet || 24;
        const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--deck-scale")) || 1;
        if (dist < reach) { const f = (1 - dist / reach); m.style.translate = `${dx / s * f * pull / 100}px ${dy / s * f * pull / 100}px`; }
        else m.style.translate = "0 0";
      });
    });
    document.addEventListener("pointerout", e => {
      const t = e.target.closest?.("[data-tilt]");
      if (t && !t.contains(e.relatedTarget)) t.style.transform = "";
    });
  }

  /* ── 시작 ── */
  const start = Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1);
  const boot = () => go(start, { dir: 1 });
  document.fonts?.ready ? document.fonts.ready.then(boot) : boot();

  window.Deck = { go: n => go(n), next, prev, get index() { return cur; }, slides };
})();
