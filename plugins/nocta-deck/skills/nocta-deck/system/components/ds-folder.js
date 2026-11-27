/* ==========================================================================
   <ds-folder> — 유리 폴더 (Figma "Glass Folder — Cursor motion" 모션 그대로)
   마우스 올림 → 파일이 살짝 올라옴 (560ms) · 클릭 → 부채꼴로 펼침 (630ms)
   벗어남 → 복귀 (586ms) · 파일 간 시차 45ms · cubic-bezier(.45,1.45,.8,1)

   <ds-folder label="Memories" sub="1998-2026" style="width:700px">
     <img src="a.jpg" data-name="childhood" data-meta="PNG · 4.8 MB">
     <img src="b.jpg" data-name="shopping"  data-meta="24 images">
     <img src="c.jpg" data-name="picnic"    data-meta="1.2 MB">
     <img src="sticker.png" data-sticker style="left:540px; top:420px; width:150px; rotate:-8deg">
   </ds-folder>

   속성: color="#hex"  demo(원본 6.4s 시연을 반복)  open(펼친 상태로 시작)
   메서드: el.peek() · el.open() · el.close() · el.toggle()
   ========================================================================== */
(() => {
  const FW = 705.34, FH = 676.3;                 // Figma 폴더 크기 (내부 좌표계)
  const POP = "cubic-bezier(0.45, 1.45, 0.8, 1)";
  const DUR = { peek: 560, open: 630, idle: 586 };
  const STAGGER = 45;
  const BACK = "M1.03727 110.2C1.03727 86.5159 21.4714 67.3149 46.6769 67.3149H303.919C353.707 67.3149 357.856 1.03727 411.794 1.03727H660.738C685.943 1.03727 706.378 20.2383 706.378 43.9228V488.373C706.378 512.057 685.943 531.258 660.738 531.258H46.6769C21.4714 531.258 1.03727 512.057 1.03727 488.373V110.2Z";
  const FRONT = "M0 45.6397C0 20.4341 20.4341 0 45.6397 0H244.795C298.732 0 302.881 66.385 356.819 66.385H659.701C684.906 66.385 705.34 86.8191 705.34 112.025V365.117C705.34 390.323 684.906 410.757 659.701 410.757H45.6397C20.4341 410.757 0 390.323 0 365.117V45.6397Z";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let uid = 0;

  const css = `
  ds-folder { display: block; position: relative; width: ${FW}px; aspect-ratio: ${FW} / ${FH}; -webkit-tap-highlight-color: transparent; outline: none; cursor: pointer; }
  ds-folder:focus-visible { outline: 4px solid var(--accent, #C8FF00); outline-offset: 12px; border-radius: 40px; }
  ds-folder > img, ds-folder > [data-sticker] { display: none; }
  ds-folder .df-stage { position: absolute; left: 0; top: 0; width: ${FW}px; height: ${FH}px; transform-origin: 0 0; pointer-events: none;
    filter: drop-shadow(0 99.6px 60.2px rgba(13,13,13,.01)) drop-shadow(0 43.6px 43.6px rgba(13,13,13,.02)) drop-shadow(0 10.4px 24.9px rgba(13,13,13,.02)); }
  ds-folder .df-back { position: absolute; left: -1.037px; top: 145.04px; width: 707.415px; height: 532.295px; overflow: visible; }
  ds-folder .df-clip { position: absolute; left: -207.45px; top: -414.91px; width: 1120.25px; height: 1070.46px; overflow: clip; }
  ds-folder .df-file { position: absolute; width: 564.27px; height: 381.71px; border-radius: 33.19px; overflow: hidden; transform-origin: 0 0; translate: 0 0; rotate: 0deg; will-change: translate, rotate; background: #222; }
  ds-folder .df-file img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  ds-folder .df-file::after { content: ""; position: absolute; inset: 0 0 auto; height: 96px; background: linear-gradient(rgba(0,0,0,.28), transparent); }
  ds-folder .df-file b, ds-folder .df-file i { position: absolute; z-index: 1; top: 23px; white-space: nowrap; font-family: "Inter", var(--f-sans, system-ui); font-style: normal; }
  ds-folder .df-file b { left: 29px; font-size: 25.93px; font-weight: 600; color: #fafafa; }
  ds-folder .df-file i { right: 29px; top: 27px; font-size: 20.75px; font-weight: 400; color: rgba(250,250,250,.66); }
  ds-folder .df-front { position: absolute; left: 0; bottom: 0; width: ${FW}px; height: 410.757px; transform-origin: 50% 100%; transform: rotateX(-26deg); }
  ds-folder .df-blur { position: absolute; inset: 0; -webkit-backdrop-filter: blur(10.37px); backdrop-filter: blur(10.37px); clip-path: path("${FRONT}"); }
  ds-folder .df-front svg { position: absolute; inset: 0; overflow: visible; }
  ds-folder .df-label { position: absolute; left: 45.64px; top: 526.93px; display: flex; flex-direction: column; gap: 4px; white-space: nowrap; }
  ds-folder .df-label b { font: italic 700 49.79px/1.35 "Figma Hand", "Shantell Sans", cursive; letter-spacing: .02em; color: #4a4142; text-transform: capitalize; }
  ds-folder .df-label span { font: 400 29.04px/1.3 "Saans Mono", var(--f-mono, ui-monospace); letter-spacing: .05em; color: rgba(20,20,22,.49); }
  ds-folder .df-stickers { position: absolute; inset: 0; }
  ds-folder .df-stickers > * { position: absolute; display: block; }
  ds-folder .df-pulse { position: absolute; width: 132px; height: 132px; margin: -66px 0 0 -66px; border: 6px solid #fff; border-radius: 50%; opacity: 0; scale: .3; }
  `;
  if (!document.getElementById("ds-folder-css")) {
    const st = document.createElement("style"); st.id = "ds-folder-css"; st.textContent = css; document.head.appendChild(st);
    if (!document.querySelector('link[href*="Shantell"]')) {
      const l = document.createElement("link"); l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Shantell+Sans:ital,wght@1,700&display=swap";
      document.head.appendChild(l);
    }
  }

  // 파일 수에 맞춰 원본 포즈를 일반화 (3장일 때 원본 값과 동일)
  function poses(n) {
    const out = { idle: [], peek: [], open: [] };
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;      // -1 … 1
      out.idle.push({ x: 0, y: 0, r: 0 });
      out.peek.push({ x: 16.596 * t, y: -105.801 - 10.373 * t, r: 1.4 * t });
      out.open.push({ x: 82.981 * t, y: -172.186 + 31.118 * t, r: 5 * t });
    }
    return out;
  }

  class DsFolder extends HTMLElement {
    connectedCallback() {
      if (this._built) return; this._built = true;
      this.state = "idle";
      const id = ++uid;
      const color = this.getAttribute("color") || getComputedStyle(this).getPropertyValue("--folder").trim() || "#FFDD61";
      const imgs = [...this.querySelectorAll(":scope > img:not([data-sticker])")];
      const stickers = [...this.querySelectorAll(":scope > [data-sticker]")];
      const lefts = [277.99, 284.21, 269.69];

      const stage = document.createElement("div"); stage.className = "df-stage";
      stage.innerHTML = `
        <svg class="df-back" viewBox="0 0 707.415 532.295" fill="none"><path d="${BACK}" style="fill:${color};stroke:color-mix(in srgb, ${color} 88%, #000)" stroke-width="2.07"/></svg>
        <div class="df-clip"></div>
        <div class="df-front"><div class="df-blur"></div>
          <svg viewBox="0 0 705.34 410.757" fill="none">
            <defs>
              <linearGradient id="dfF${id}" x1="352" y1="0" x2="352" y2="410" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity=".16"/><stop offset=".42" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#FCFCFC" stop-opacity=".93"/></linearGradient>
              <linearGradient id="dfS${id}" x1="352" y1="0" x2="352" y2="410" gradientUnits="userSpaceOnUse"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
            </defs>
            <path d="${FRONT}" fill="url(#dfF${id})" stroke="url(#dfS${id})" stroke-width="4.98"/>
          </svg></div>
        <div class="df-label"><b></b><span></span></div>
        <div class="df-stickers"></div>
        <div class="df-pulse"></div>`;
      stage.querySelector(".df-label b").textContent = this.getAttribute("label") || "";
      stage.querySelector(".df-label span").textContent = this.getAttribute("sub") || "";
      const clip = stage.querySelector(".df-clip");
      this.files = imgs.map((img, i) => {
        const f = document.createElement("div"); f.className = "df-file";
        f.style.left = lefts[i % 3] + "px"; f.style.top = (668 + 31.125 * i) + "px";
        const im = document.createElement("img"); im.src = img.src; im.alt = img.alt || img.dataset.name || "";
        const b = document.createElement("b"); b.textContent = img.dataset.name || "";
        const m = document.createElement("i"); m.textContent = img.dataset.meta || "";
        f.append(im, b, m); clip.appendChild(f); return f;
      });
      const st = stage.querySelector(".df-stickers");
      stickers.forEach(s => { const c = s.cloneNode(true); c.removeAttribute("data-sticker"); st.appendChild(c); });
      this.pulse = stage.querySelector(".df-pulse");
      this.appendChild(stage);
      this.stage = stage;
      this.P = poses(this.files.length);

      const fit = () => { stage.style.transform = `scale(${this.offsetWidth / FW})`; };
      new ResizeObserver(fit).observe(this); fit();

      this.tabIndex = 0;
      this.setAttribute("role", "button");
      this.setAttribute("aria-pressed", "false");
      this.setAttribute("aria-label", `${this.getAttribute("label") || "folder"} — 열기`);

      this.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") { this.stopDemo(true); if (this.state === "idle") this.go("peek"); } });
      this.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") { this.go("idle"); this.resumeDemoLater(); } });
      this.addEventListener("pointerdown", e => {
        if (e.button !== 0) return;
        this.stopDemo(true);
        const r = this.getBoundingClientRect();
        this.ping((e.clientX - r.left) / r.width * FW, (e.clientY - r.top) / r.height * FH);
        if (e.pointerType === "touch") this.go(this.state === "open" ? "idle" : "open");
        else this.go(this.state === "open" ? "peek" : "open");
      });
      this.addEventListener("keydown", e => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault(); e.stopPropagation();          // 덱의 다음 슬라이드 키와 겹치지 않게
        this.ping(FW / 2, FH * .72); this.toggle();
      });
      this.addEventListener("focus", () => { if (this.state === "idle") this.go("peek"); });
      this.addEventListener("blur", () => this.go("idle"));

      if (this.hasAttribute("open")) this.go("open", true);
      if (this.hasAttribute("demo")) {
        const slide = this.closest(".slide");
        if (slide) {
          slide.addEventListener("slide:enter", () => this.startDemo());
          slide.addEventListener("slide:leave", () => this.stopDemo());
          if (slide.classList.contains("is-active")) this.startDemo();
        } else this.startDemo();
      }
    }

    peek() { this.go("peek"); } open() { this.go("open"); } close() { this.go("idle"); }
    toggle() { this.go(this.state === "open" ? "peek" : "open"); }

    go(next, instant = false) {
      if (next === this.state) return;
      this.state = next;
      this.setAttribute("aria-pressed", String(next === "open"));
      this.files.forEach((el, i) => {
        const cs = getComputedStyle(el);
        const from = { translate: cs.translate === "none" ? "0px 0px" : cs.translate, rotate: cs.rotate === "none" ? "0deg" : cs.rotate };
        el.getAnimations().forEach(a => a.cancel());
        const p = this.P[next][i];
        const to = { translate: `${p.x}px ${p.y}px`, rotate: `${p.r}deg` };
        Object.assign(el.style, to);
        if (!instant && !reduce) el.animate([from, to], { duration: DUR[next], delay: i * STAGGER, easing: POP, fill: "backwards" });
      });
    }

    ping(x, y) {
      if (reduce) return;
      const p = this.pulse; p.getAnimations().forEach(a => a.cancel());
      p.style.left = x + "px"; p.style.top = y + "px";
      p.animate([{ opacity: 0, easing: "ease-out" }, { offset: .12, opacity: .85, easing: "ease-out" }, { opacity: 0 }], { duration: 500 });
      p.animate([{ scale: .3 }, { scale: 1.65 }], { duration: 500, easing: "ease-out" });
    }

    // 원본 타임라인 시연: 0.77s 올림 → 2.08s 클릭 → 3.69s 복귀, 6.4s 반복
    startDemo() {
      if (reduce || this._demo) return;
      const cycle = () => {
        this._t = [
          setTimeout(() => this.go("peek"), 765),
          setTimeout(() => { this.ping(FW * .62, FH * .62); this.go("open"); }, 2078),
          setTimeout(() => this.go("idle"), 3690),
        ];
      };
      cycle(); this._demo = setInterval(cycle, 6400);
    }
    stopDemo(user = false) {
      clearInterval(this._demo); this._demo = null;
      (this._t || []).forEach(clearTimeout); this._t = [];
      clearTimeout(this._resume);
      if (user) this._userPaused = true;
    }
    resumeDemoLater() {
      if (!this.hasAttribute("demo")) return;
      clearTimeout(this._resume);
      this._resume = setTimeout(() => {
        const slide = this.closest(".slide");
        if (!slide || slide.classList.contains("is-active")) { this._userPaused = false; this.startDemo(); }
      }, 2500);
    }
  }
  customElements.define("ds-folder", DsFolder);
})();
