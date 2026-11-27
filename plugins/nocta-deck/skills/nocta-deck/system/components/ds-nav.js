/* ==========================================================================
   <ds-nav> — 내비게이션 글로우 카드 (Figma "nav-glow" 10초 루프)
   원근 도로를 따라 퍽이 달리고, 직진 → 우회전 → 직진 → 좌회전 → 직진 → 우회전.
   카메라 회전 곡선·화살표 전환·진행바는 Figma 키프레임 실측값 그대로.
   도로는 캔버스로 실시간 투영 (Figma는 300프레임 플립북).

   <ds-nav eyebrow="Turn right onto" street="Neftchilar Ave" distance="350 m"></ds-nav>

   속성: eyebrow · street · distance · color="#8C7BFF"(글로우) · speed="1"(재생 배속)
   크기: 기본 560×678. style="width:700px" 처럼 너비만 주면 비율 유지.
   메서드: el.play() · el.pause() · el.restart()
   ========================================================================== */
(() => {
  const W = 560, H = 678, LOOP = 10;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Figma ground 회전 (도, 0.1초 간격) — 오른쪽 회전이 +
  const CAM = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,.07,1.12,3.44,7.05,11.93,18,24.33,30.64,36.05,40.19,43.06,44.65,45,45,45,45,45,45,45,45,45,45,45,45,45,45,45,45,45,45,45,45,45,44.74,43.3,40.58,36.58,31.31,25.04,18.71,12.55,7.53,3.79,1.31,.12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,.57,2.41,5.52,9.91,15.58,21.91,28.25,34.14,38.76,42.11,44.19,44.99,45,45,45,45,45,45,45,45];

  // 투영 (Figma 레이어 실측: 지평선 y≈109, 차선 ±1 → 바닥에서 ±137px, 퍽 y=417)
  const CX = W / 2, YH = 109, F = 600, CH = 3.22, BACK = 6.3;
  const V = 7.5, LAG = 0.42, DT = 1 / 60;
  const T0 = -3, T1 = 2 * LOOP + 6;   // 미리 계산하는 경로 구간 (초)

  const EASE_IN = "cubic-bezier(0.22, 1, 0.36, 1)", EASE_OUT = "cubic-bezier(0.55, 0, 0.45, 1)";
  // 화살표 투명도 키프레임 (Figma 그대로, % 단위)
  const kf = (name, list) => `@keyframes ${name} {` + list.map(([p, o, e]) => ` ${p}% { opacity: ${o};${e ? ` animation-timing-function: ${e};` : ""} }`).join("") + " }";
  const css = `
  ds-nav { display: block; position: relative; width: ${W}px; aspect-ratio: ${W} / ${H}; --dn-glow: #8C7BFF; container-type: inline-size; }
  ds-nav .dn-stage { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 0 0; }
  ds-nav .dn-card { position: absolute; inset: 0; border-radius: 132px; overflow: hidden; isolation: isolate;
    background: linear-gradient(180deg, #1f1f26 0%, #121217 34%, #0d0d12 60%, #17142c 100%);
    box-shadow: inset 0 1.5px 0 rgba(255,255,255,.22), inset 0 0 12px rgba(255,255,255,.07), inset 0 0 60px rgba(160,150,255,.08),
      0 40px 100px -10px color-mix(in srgb, var(--dn-glow) 55%, transparent), 0 16px 40px rgba(0,0,0,.55); }
  ds-nav .dn-light { position: absolute; left: 70px; top: 320px; width: 420px; height: 300px; border-radius: 50%; background: var(--dn-glow); opacity: .35; filter: blur(110px); }
  ds-nav canvas { position: absolute; inset: 0; width: ${W}px; height: ${H}px;
    -webkit-mask-image: linear-gradient(transparent 118px, #000 250px); mask-image: linear-gradient(transparent 118px, #000 250px); }
  ds-nav .dn-haze { position: absolute; left: 0; right: 0; top: 393px; bottom: 0; -webkit-backdrop-filter: blur(40px); backdrop-filter: blur(40px);
    -webkit-mask-image: linear-gradient(transparent, #000 70%); mask-image: linear-gradient(transparent, #000 70%);
    background: linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--dn-glow) 30%, transparent) 60%, color-mix(in srgb, var(--dn-glow) 80%, #fff 0%) 100%); }
  ds-nav .dn-core { position: absolute; left: -52px; top: 626px; width: 663px; height: 192px; border-radius: 50%; background: color-mix(in srgb, var(--dn-glow) 85%, #fff); filter: blur(52px); opacity: .9; }
  ds-nav .dn-corner { position: absolute; top: 538px; width: 339px; height: 280px; border-radius: 50%; background: var(--dn-glow); filter: blur(81px); opacity: .55; }
  ds-nav .dn-corner.is-l { left: -192px; } ds-nav .dn-corner.is-r { left: 413px; }
  ds-nav .dn-puck { position: absolute; left: ${CX - 46.5}px; top: ${417 - 34}px; width: 93px; height: 64px; transform-origin: 50% 53%;
    filter: drop-shadow(0 0 10px rgba(255,255,255,.55)) drop-shadow(0 6px 34px color-mix(in srgb, var(--dn-glow) 90%, transparent)); }
  ds-nav .dn-info { position: absolute; left: 56px; top: 56px; width: 297px; font-family: var(--f-sans, "Poppins", system-ui); color: #fff; }
  ds-nav .dn-eyebrow { font: 500 13px/1 var(--f-sans, system-ui); letter-spacing: .08em; text-transform: uppercase; color: rgba(255,255,255,.42); }
  ds-nav .dn-street { margin-top: 14px; font-size: 32px; font-weight: 500; line-height: 1.2; letter-spacing: -.01em; white-space: nowrap; }
  ds-nav .dn-row { display: flex; align-items: center; gap: 12px; margin-top: 18px; }
  ds-nav .dn-track { position: relative; width: 232px; height: 5px; border-radius: 9px; background: rgba(255,255,255,.1); }
  ds-nav .dn-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 12px; border-radius: inherit;
    background: linear-gradient(90deg, color-mix(in srgb, var(--dn-glow) 80%, #000), color-mix(in srgb, var(--dn-glow) 60%, #fff)); box-shadow: 0 0 10px var(--dn-glow);
    animation: dn-progress ${LOOP}s linear infinite; }
  ds-nav .dn-dist { font: 500 14px/1 var(--f-sans, system-ui); color: rgba(255,255,255,.85); white-space: nowrap; }
  ds-nav .dn-turn { position: absolute; left: 44px; top: 524px; width: 110px; height: 110px; border-radius: 30px;
    background: rgba(255,255,255,.1); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px);
    box-shadow: inset 0 1.5px 0 rgba(255,255,255,.35), inset 0 0 11px rgba(255,255,255,.12), inset 0 0 37px rgba(255,255,255,.08); }
  ds-nav .dn-turn svg { position: absolute; left: 0; top: 0; width: 110px; height: 110px; opacity: 0; filter: drop-shadow(0 2px 10px rgba(0,0,0,.35)); }
  ds-nav .dn-turn .is-right { animation: dn-right ${LOOP}s linear infinite; }
  ds-nav .dn-turn .is-left { animation: dn-left ${LOOP}s linear infinite; }
  ds-nav .dn-turn .is-straight { opacity: 1; animation: dn-straight ${LOOP}s linear infinite; }
  ds-nav.is-paused * { animation-play-state: paused !important; }
  @keyframes dn-progress { from { width: 12px; } to { width: 232px; } }
  ${kf("dn-right", [[0, 0], [5, 0, EASE_IN], [7.5, 1], [22.155, 1, EASE_OUT], [24.155, 0], [73.64, 0, EASE_IN], [76.14, 1], [87.538, 1, EASE_OUT], [89.538, 0], [100, 0]])}
  ${kf("dn-left", [[0, 0], [40.949, 0, EASE_IN], [43.449, 1], [54.846, 1, EASE_OUT], [56.846, 0], [100, 0]])}
  ${kf("dn-straight", [[0, 1], [3, 1, EASE_OUT], [5, 0], [24.155, 0, EASE_IN], [26.655, 1], [38.949, 1, EASE_OUT], [40.949, 0], [56.846, 0, EASE_IN], [59.346, 1], [71.64, 1, EASE_OUT], [73.64, 0], [89.538, 0, EASE_IN], [92.038, 1], [100, 1]])}
  `;
  if (!document.getElementById("ds-nav-css")) {
    const st = document.createElement("style"); st.id = "ds-nav-css"; st.textContent = css; document.head.appendChild(st);
  }

  const ARROW = {
    straight: `<path d="M55 84V32M36 50l19-19 19 19" />`,
    right: `<path d="M40 86V60c0-11 8-19 19-19h22M68 28l14 13-14 13" />`,
    left: `<path d="M70 86V60c0-11-8-19-19-19H29M42 28L28 41l14 13" />`,
  };
  const arrowSvg = k => `<svg class="is-${k}" viewBox="0 0 110 110" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${ARROW[k]}</svg>`;
  const PUCK = `<svg viewBox="0 0 93 64" width="93" height="64"><defs>
      <linearGradient id="dnp-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E4DEFF"/></linearGradient>
      <linearGradient id="dnp-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <path d="M43.2 4.6a4 4 0 0 1 6.6 0l39.3 50.2c2.6 3.4-1 7.9-4.9 6.1L48.7 45.6a5 5 0 0 0-4.4 0L8.8 60.9c-3.9 1.8-7.5-2.7-4.9-6.1z" fill="url(#dnp-a)"/>
    <path d="M46.5 6 46.5 44" stroke="url(#dnp-b)" stroke-width="1.2" opacity=".5"/></svg>`;

  // ---- 경로 미리 계산 -------------------------------------------------------
  const camDeg = t => {                        // 주기 연장: 10초마다 +45°
    const k = Math.floor(t / LOOP), u = (t - k * LOOP) / 0.1, i = Math.min(Math.floor(u), 99), f = u - i;
    return CAM[i] + (CAM[i + 1] - CAM[i]) * f + 45 * k;
  };
  const rad = d => d * Math.PI / 180;
  const N = Math.round((T1 - T0) / DT) + 1;
  const PX = new Float32Array(N), PY = new Float32Array(N), PH = new Float32Array(N);
  { let x = 0, y = 0;
    for (let i = 0; i < N; i++) {
      const t = T0 + i * DT, h = rad(camDeg(t - LAG));   // 차는 카메라보다 LAG초 늦게 꺾음
      PX[i] = x; PY[i] = y; PH[i] = h;
      x += Math.sin(h) * V * DT; y += Math.cos(h) * V * DT;
    } }
  const idx = t => Math.max(0, Math.min(N - 1, Math.round((t - T0) / DT)));

  class DsNav extends HTMLElement {
    connectedCallback() {
      if (this.stage) return;
      const a = n => (this.getAttribute(n) || "").replace(/[<>&]/g, "");
      if (this.hasAttribute("color")) this.style.setProperty("--dn-glow", this.getAttribute("color"));
      this.innerHTML = `<div class="dn-stage"><div class="dn-card">
          <div class="dn-light"></div><canvas></canvas>
          <div class="dn-corner is-l"></div><div class="dn-corner is-r"></div><div class="dn-haze"></div><div class="dn-core"></div>
          <div class="dn-puck">${PUCK}</div>
          <div class="dn-info"><div class="dn-eyebrow">${a("eyebrow") || "Turn right onto"}</div>
            <div class="dn-street">${a("street") || "Neftchilar Ave"}</div>
            <div class="dn-row"><div class="dn-track"><div class="dn-fill"></div></div><span class="dn-dist">${a("distance") || "350 m"}</span></div></div>
          <div class="dn-turn">${arrowSvg("right")}${arrowSvg("left")}${arrowSvg("straight")}</div>
        </div></div>`;
      this.stage = this.querySelector(".dn-stage");
      this.puck = this.querySelector(".dn-puck");
      this.cv = this.querySelector("canvas");
      this.ctx = this.cv.getContext("2d");
      const dpr = Math.min(2, devicePixelRatio || 1) * 1.5;
      this.cv.width = W * dpr; this.cv.height = H * dpr; this.ctx.scale(dpr, dpr);
      this.speed = parseFloat(this.getAttribute("speed")) || 1;
      this.glow = getComputedStyle(this).getPropertyValue("--dn-glow").trim() || "#8C7BFF";

      new ResizeObserver(() => { this.stage.style.scale = this.clientWidth / W; }).observe(this);
      this.t = 0; this.draw(0);
      if (reduce) { this.classList.add("is-paused"); return; }
      const slide = this.closest(".slide");
      if (slide) {
        slide.addEventListener("slide:enter", () => this.restart());
        slide.addEventListener("slide:leave", () => this.pause());
        if (slide.classList.contains("is-active")) this.restart(); else this.pause();
      } else this.play();
    }
    disconnectedCallback() { cancelAnimationFrame(this.raf); }

    restart() { this.t = 0; this.getAnimations({ subtree: true }).forEach(an => { an.currentTime = 0; }); this.play(); }
    pause() { cancelAnimationFrame(this.raf); this.raf = 0; this.classList.add("is-paused"); }
    play() {
      if (this.raf) return;
      this.classList.remove("is-paused");
      this.getAnimations({ subtree: true }).forEach(an => { an.playbackRate = this.speed; });
      let last = performance.now();
      const tick = now => {
        this.t = (this.t + (now - last) / 1000 * this.speed) % LOOP; last = now;
        this.draw(this.t);
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }

    // 세계 좌표 → 화면 (카메라는 차 뒤 BACK 만큼, 카메라 방향 기준)
    draw(t) {
      t += LOOP;                                    // 앞뒤 여유가 있는 구간 사용
      const ctx = this.ctx, i0 = idx(t), hc = rad(camDeg(t));
      const fx = Math.sin(hc), fy = Math.cos(hc), rx = fy, ry = -fx;
      const cx = PX[i0] - fx * BACK, cy = PY[i0] - fy * BACK;
      const proj = (x, y) => {
        const dx = x - cx, dy = y - cy, z = dx * fx + dy * fy;
        if (z < 0.6) return null;
        return [CX + F * (dx * rx + dy * ry) / z, YH + F * CH / z, z];
      };
      // 경로 i 에서 법선 방향으로 k 만큼 떨어진 점
      const at = (i, k) => proj(PX[i] + Math.cos(PH[i]) * k, PY[i] - Math.sin(PH[i]) * k);
      const iA = idx(t - 1.6), iB = idx(t + 5.2), step = 2;
      const fade = z => Math.max(0, Math.min(1, (34 - z) / 14));

      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = "round"; ctx.lineJoin = "round";

      // 노면 (차선 ±1 사이)
      ctx.beginPath(); let first = true;
      for (let i = iA; i <= iB; i += step) { const p = at(i, -1); if (!p) continue; first ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); first = false; }
      for (let i = iB; i >= iA; i -= step) { const p = at(i, 1); if (p) ctx.lineTo(p[0], p[1]); }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, YH, 0, H);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.4, "rgba(170,160,255,.05)"); g.addColorStop(1, "rgba(170,160,255,.10)");
      ctx.fillStyle = g; ctx.fill();

      // 차선 (가까운 ±1, 먼 ±2.8)
      const stroke = (k, alpha, wk, color) => {
        let prev = null;
        for (let i = iA; i <= iB; i += step) {
          const p = at(i, k);
          if (p && prev) {
            const z = (p[2] + prev[2]) / 2, al = alpha * fade(z);
            if (al > 0.01) {
              ctx.strokeStyle = color(al); ctx.lineWidth = Math.max(.6, F * wk / z);
              ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
            }
          }
          prev = p;
        }
      };
      const white = al => `rgba(235,232,255,${al})`;
      stroke(-2.8, .16, .02, white); stroke(2.8, .16, .02, white);
      stroke(-1, .4, .03, white); stroke(1, .4, .03, white);

      // 경로 글로우 (앞쪽 진하게, 지나온 쪽은 아래로 사라짐)
      const route = (blur, wk, alphaAhead, alphaPast, color) => {
        ctx.save(); if (blur) ctx.filter = `blur(${blur}px)`;
        let prev = null;
        for (let i = iA; i <= iB; i += step) {
          const p = at(i, 0);
          if (p && prev) {
            const z = (p[2] + prev[2]) / 2, ahead = i >= i0;
            const al = (ahead ? alphaAhead : alphaPast * Math.max(0, 1 - (i0 - i) / (iA === i0 ? 1 : (i0 - iA)))) * fade(z);
            if (al > 0.01) {
              ctx.strokeStyle = color(al); ctx.lineWidth = F * wk / z;
              ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
            }
          }
          prev = p;
        }
        ctx.restore();
      };
      const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(this.glow) || [0, "8c", "7b", "ff"];
      const rgb = [1, 2, 3].map(j => parseInt(m[j], 16)).join(",");
      const glowA = al => `rgba(${rgb},${al})`;
      route(10, .36, .8, .85, glowA);
      route(0, .13, 1, .8, al => `rgba(150,138,255,${al})`);
      route(0, .045, .95, .5, al => `rgba(236,232,255,${al})`);

      // 경로 위 빛 펄스 (차보다 빠르게 앞으로)
      const span = idx(t + 4.6) - i0;
      for (let k = 0; k < 3; k++) {
        const u = ((t * 0.55 + k / 3) % 1), i = i0 + Math.round(u * span), p = at(i, 0), q = at(i + 6, 0);
        if (!p || !q) continue;
        ctx.strokeStyle = `rgba(255,255,255,${.9 * fade(p[2]) * Math.sin(Math.PI * u)})`;
        ctx.lineWidth = F * .05 / p[2];
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      }

      // 퍽: 차 방향 - 카메라 방향 (우회전 땐 카메라가 먼저 돌아 퍽이 왼쪽을 봄)
      this.puck.style.rotate = `${(PH[i0] - hc) * 180 / Math.PI}deg`;
    }
  }
  customElements.define("ds-nav", DsNav);
})();
