/* NOCTA LAB 프로토타입 공통 엔진
   Lab.fit(stage) · new Lab.Dots(canvas) · new Lab.Hud(root) · Lab.keys(next, prev, extra) */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  function fit(stage) {
    const f = () => stage.style.setProperty("--fit", Math.min(innerWidth / 1920, innerHeight / 1080));
    addEventListener("resize", f); f();
  }

  // ---- 점 필드: 각성도(arousal)에 따라 흔들림·깜빡임, 심박(bpm)마다 파동 -----------------
  // opts: gap(격자 간격) size(도트 지름) off(첫 도트 위치) base(평상시 도트 밝기 배율 — 셰이더 배경이 있으면 0: 파동·반짝임만 그림)
  class Dots {
    constructor(cv, { gap = 26, size = 4.6, off = 0, base = 1, hot = .985 } = {}) {
      this.cv = cv; this.ctx = cv.getContext("2d");
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = 1920 * dpr; cv.height = 1080 * dpr; this.ctx.scale(dpr, dpr);
      this.gap = gap; this.size = size; this.off0 = off; this.base = base; this.hotK = hot;   // 배경 도트 지름 (전부 같은 크기)
      this.center = [960, 540]; this.autoWave = true;
      this.spr = Object.fromEntries(Object.entries({ base: "#B4BEFF", lime: "#C8FF00", red: "#FF6E5A" }).map(([k, c]) => [k, Dots.sprite(c, dpr)]));
      this.cur = { arousal: .2, bpm: 72, tint: 0, scroll: 0, glow: .5 };
      this.tgt = { ...this.cur };
      this.cols = Math.ceil(1920 / this.gap) + 1; this.rows = Math.ceil(1080 / this.gap) + 3;
      this.seed = Array.from({ length: this.cols * 200 }, () => Math.random());
      this.parts = null; this.phase = 0; this.t0 = performance.now(); this.last = this.t0;
      this.waves = [];
      requestAnimationFrame(this.tick);
    }
    static sprite(color, dpr, d = 32) {
      const c = document.createElement("canvas"); c.width = c.height = d; const x = c.getContext("2d");
      x.fillStyle = color; x.beginPath(); x.arc(d / 2, d / 2, d / 2 - .5, 0, 7); x.fill(); return c;
    }
    set(o) {
      if (o.center) { this.center = o.center; delete o.center; }
      if ("autoWave" in o) { this.autoWave = o.autoWave; delete o.autoWave; }
      Object.assign(this.tgt, o);
    }
    wave() { this.waves.push(performance.now()); }
    // 다른 캔버스에 이 도트 필드를 그대로 비춰 그림 (chapter 2 시트 배경)
    mirrorTo(canvas) {
      this.mirror = canvas?.getContext("2d") ?? null;
      if (this.mirror) this.mirror.globalCompositeOperation = "copy";
    }
    // 점들이 글자/형태로 모임
    assemble(text, { x = 960, y = 540, size = 240, font = "700 1em Poppins, sans-serif", step = 9 } = {}) {
      const oc = document.createElement("canvas"); oc.width = 1920; oc.height = 1080;
      const c = oc.getContext("2d"); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = font.replace("1em", size + "px"); c.fillText(text, x, y);
      const d = c.getImageData(0, 0, 1920, 1080).data, pts = [];
      for (let yy = 0; yy < 1080; yy += step) for (let xx = 0; xx < 1920; xx += step) if (d[(yy * 1920 + xx) * 4 + 3] > 128) pts.push([xx, yy]);
      this.parts = pts.map(([tx, ty]) => ({ x: Math.random() * 1920, y: 1080 + Math.random() * 600, tx, ty, d: Math.random() * 900 }));
      this.partsT = performance.now(); this.partsOut = false;
    }
    scatter() { if (this.parts) { this.partsOut = true; this.partsT = performance.now(); } }
    tick = now => {
      const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
      const c = this.cur, g = this.tgt, k = 1 - Math.pow(.02, dt);
      for (const key in g) c[key] = lerp(c[key], g[key], key === "scroll" ? 1 - Math.pow(.0005, dt) : k);
      // 심박 파동
      this.phase += dt * c.bpm / 60;
      if (this.phase >= 1) { this.phase -= 1; if (this.autoWave) this.waves.push(now); }
      this.waves = this.waves.filter(w => now - w < 5200);
      this.draw(now);
      if (this.mirror) { const { width, height } = this.mirror.canvas; this.mirror.drawImage(this.cv, 0, 0, width, height); }
      requestAnimationFrame(this.tick);
    };
    draw(now) {
      const ctx = this.ctx, c = this.cur, gap = this.gap, t = (now - this.t0) / 1000;
      ctx.clearRect(0, 0, 1920, 1080);
      const off = ((c.scroll % gap) + gap) % gap, row0 = Math.floor(c.scroll / gap);
      const jit = reduce ? 0 : c.arousal * gap * .19;
      for (let r = -1; r < this.rows; r++) {
        const y0 = r * gap - off + this.off0, rr = r + row0;
        for (let q = 0; q < this.cols; q++) {
          const s = this.seed[((rr % 200) + 200) % 200 * this.cols + q] ?? .5;
          let x = q * gap + this.off0, y = y0;
          if (jit) { x += Math.sin(t * (1 + s * 2.6) + s * 40) * jit * s; y += Math.cos(t * (.8 + s * 2.2) + s * 20) * jit * s; }   // 천천히 흔들림
          // 파동: 중심에서 퍼지는 고리
          let w = 0;
          for (const wt of this.waves) {
            const rad = (now - wt) / 1000 * Dots.WAVE, dist = Math.hypot(x - this.center[0], y - this.center[1]);
            w += Math.max(0, 1 - Math.abs(dist - rad) / 90) * Math.max(0, 1 - rad / 1500);
          }
          const flick = c.arousal > .3 && !reduce ? (Math.sin(t * 4.5 * s + s * 99) > .93 ? c.arousal : 0) : 0;
          const a = (.1 + s * .14 * c.glow) * this.base + w * .6 + flick * .6;
          const hot = s > this.hotK || flick > 0, D = this.size;
          if (!hot && a < .02) continue;
          ctx.globalAlpha = Math.min(1, hot ? a + .25 : a);
          ctx.drawImage(hot ? (c.arousal > .5 ? this.spr.red : this.spr.lime) : this.spr.base, x - D / 2, y - D / 2, D, D);
        }
      }
      ctx.globalAlpha = 1;
      if (this.parts) {
        const el = now - this.partsT;
        for (const p of this.parts) {
          const u = Math.max(0, Math.min(1, (el - p.d * (this.partsOut ? .3 : 1)) / 1400));
          const e = this.partsOut ? u * u : 1 - Math.pow(1 - u, 4);
          const x = this.partsOut ? lerp(p.tx, p.x, e) : lerp(p.x, p.tx, e);
          const y = this.partsOut ? lerp(p.ty, p.y - 1400, e) : lerp(p.y, p.ty, e);
          const pulse = 1 + (this.waves.length ? .4 * Math.max(0, 1 - (now - this.waves[this.waves.length - 1]) / 400) : 0);
          ctx.globalAlpha = .35 + .65 * e;
          const sz = this.size * 1.6 * pulse;
          ctx.drawImage(this.spr.lime, x - sz / 2, y - sz / 2, sz, sz);
        }
        ctx.globalAlpha = 1;
        if (this.partsOut && el > 2600) this.parts = null;
      }
    }
  }

  // ---- HUD: 시각 · BPM · 단계 이름 --------------------------------------------------------
  class Hud {
    constructor(root) {
      root.insertAdjacentHTML("beforeend", `<div class="hud">
        <div class="hud-top"><span class="brand"><i></i>NOCTA LAB</span><span class="grow"></span>
          <span class="hud-clock">23:00</span><span class="hud-bpm"><span class="beat"></span><span class="n">84</span><small>BPM</small></span></div>
        <span class="hud-corner tl"></span><span class="hud-corner tr"></span><span class="hud-corner bl"></span><span class="hud-corner br"></span>
        <div class="hud-label"><b class="stage-name">AWAKE</b><span class="section">3조 · Product Design 2</span></div>
        <div class="hud-hint">→ / Space · ← · O 전체</div></div>`);
      this.el = root.querySelector(".hud"); this.bpm = 84; this.shown = 84; this.min = 23 * 60;
      this.clock = this.el.querySelector(".hud-clock"); this.n = this.el.querySelector(".n");
      requestAnimationFrame(this.tick);
    }
    set({ time, bpm, stage, section }) {
      if (bpm) { this.bpm = bpm; this.el.style.setProperty("--beat", (60 / bpm).toFixed(3) + "s"); }
      if (time) { const [h, m] = time.split(":").map(Number); this.toMin = h * 60 + m + (h < 12 ? 1440 : 0); }
      if (stage) this.el.querySelector(".stage-name").textContent = stage;
      if (section) this.el.querySelector(".section").textContent = section;
    }
    tick = () => {
      this.shown += (this.bpm - this.shown) * .05;
      this.n.textContent = Math.round(this.shown);
      if (this.toMin != null) {
        this.min += (this.toMin - this.min) * .06;
        const m = Math.round(this.min) % 1440;
        this.clock.textContent = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
      }
      requestAnimationFrame(this.tick);
    };
  }

  function keys(next, prev, extra = {}) {
    addEventListener("keydown", e => {
      if (["ArrowRight", "ArrowDown", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); next(); }
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === "f" || e.key === "F") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      else if (extra[e.key.toLowerCase()]) extra[e.key.toLowerCase()]();
    });
    let lock = 0;
    addEventListener("wheel", e => { const n = Date.now(); if (n < lock || Math.abs(e.deltaY) < 20) return; lock = n + 900; e.deltaY > 0 ? next() : prev(); }, { passive: true });
  }

  Dots.WAVE = 380;   // 파동 속도 px/s
  window.Lab = { fit, Dots, Hud, keys, reduce };
})();
