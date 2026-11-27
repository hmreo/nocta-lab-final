/* ==========================================================================
   <ds-lens> — Figma GLASS 효과의 가장자리 굴절·접힘 반사·색 분산
   ("Show Carousel" 녹화에서 실측한 곡선: m = strength·(1 − d/depth)^power)

   <ds-lens edges="x" style="width:100%; height:600px">
     … 안의 내용(정적이거나 CSS 애니메이션) …
   </ds-lens>

   속성 (기본값 = 원본 실측값)
     edges="x" | "y" | "all"   굴절시킬 가장자리 (기본 x: 좌우)
     depth="80"                굴절 띠 폭(px)
     strength="100"            가장자리에서 끌어오는 최대 거리(px). depth보다 크면 접혀서 거울 반사
     power="2.3"               곡선 급함
     splay="0.63"              굴절 방향이 중심 쪽으로 기우는 정도 (위아래로 부풀어 오름)
     dispersion="0.27"         색 분산
     light="-45" light-intensity="0.8"   가장자리 빛 (각도, 세기; 0이면 끔)

   성능: 굴절은 가장자리 띠에만 적용(안쪽 내용을 띠마다 복제)하므로 화면 전체 필터보다 훨씬 가벼움.
   제약: 복제본은 CSS 애니메이션만 따라감. JS로 움직이는 내용은 띠에 반영되지 않음.
   ========================================================================== */
(() => {
  const NS = "http://www.w3.org/2000/svg";
  let uid = 0, defs = null;
  const css = `
  ds-lens { display: block; position: relative; overflow: hidden; isolation: isolate; }
  ds-lens > .dl-main { position: absolute; inset: 0; }
  ds-lens > .dl-strip { position: absolute; overflow: hidden; pointer-events: none; }
  ds-lens > .dl-strip > .dl-inner { position: absolute; }
  ds-lens .dl-inner > .dl-main { position: absolute; inset: 0; }
  ds-lens > .dl-rim { position: absolute; pointer-events: none; mix-blend-mode: plus-lighter; }
  `;
  function ensureDefs() {
    if (defs) return defs;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    defs = document.createElementNS(NS, "defs"); svg.appendChild(defs); document.body.appendChild(svg);
    return defs;
  }

  class DsLens extends HTMLElement {
    connectedCallback() {
      if (this._built) return; this._built = true;
      ensureDefs();
      this.id_ = ++uid;
      const main = document.createElement("div"); main.className = "dl-main";
      while (this.firstChild) main.appendChild(this.firstChild);
      this.appendChild(main);
      this.main = main;
      let raf = 0, lastW = 0, lastH = 0;
      new ResizeObserver(() => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          if (this.offsetWidth === lastW && this.offsetHeight === lastH) return;
          lastW = this.offsetWidth; lastH = this.offsetHeight; this.build();
        });
      }).observe(this);
    }

    num(name, def) { const v = parseFloat(this.getAttribute(name)); return Number.isFinite(v) ? v : def; }

    build() {
      const W = this.offsetWidth, H = this.offsetHeight;
      if (!W || !H) return;
      this.querySelectorAll(":scope > .dl-strip, :scope > .dl-rim").forEach(n => n.remove());
      (this._filters || []).forEach(f => f.remove());
      this._filters = [];

      const B = this.num("depth", 80), A = this.num("strength", 100), P = this.num("power", 2.3);
      const SPLAY = this.num("splay", .63), DISP = this.num("dispersion", .27);
      const edges = (this.getAttribute("edges") || "x").toLowerCase();
      const band = Math.ceil(Math.max(B, A) + 12);
      const SCALE = 2 * (A + 8), k = DISP * .15;
      const cx = W / 2, cy = H / 2;

      const offsetAt = (gx, gy) => {
        const dl = gx, dr = W - gx, dt = gy, db = H - gy;
        const useX = edges !== "y", useY = edges !== "x";
        const cands = [];
        if (useX) cands.push([dl, 1, 0], [dr, -1, 0]);
        if (useY) cands.push([dt, 0, 1], [db, 0, -1]);
        let [d, nx, ny] = cands.reduce((m, c) => c[0] < m[0] ? c : m, [Infinity, 0, 0]);
        if (d >= B) return [0, 0];
        let rx = cx - gx, ry = cy - gy; const rl = Math.hypot(rx, ry) || 1; rx /= rl; ry /= rl;
        let dx = nx * (1 - SPLAY) + rx * SPLAY, dy = ny * (1 - SPLAY) + ry * SPLAY;
        const n = Math.hypot(dx, dy) || 1;
        const m = A * Math.pow(1 - d / B, P);
        return [dx / n * m, dy / n * m];
      };

      // 띠 영역 (x0, y0, w, h)
      const rects = [];
      if (edges !== "y") rects.push([0, 0, band, H], [W - band, 0, band, H]);
      if (edges !== "x") {
        const xs = edges === "all" ? band : 0, ws = edges === "all" ? W - 2 * band : W;
        rects.push([xs, 0, ws, band], [xs, H - band, ws, band]);
      }

      const dpr = 1; // 맵은 CSS px 기준 (필터가 알아서 확대)
      rects.forEach(([x0, y0, w, h], ri) => {
        if (w <= 0 || h <= 0) return;
        const cv = document.createElement("canvas"); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
        const ctx = cv.getContext("2d"); const img = ctx.createImageData(cv.width, cv.height), px = img.data;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
          const [ox, oy] = offsetAt(x0 + (x + .5) / dpr, y0 + (y + .5) / dpr);
          const i = (y * cv.width + x) * 4;
          px[i] = Math.round(127.5 + ox / SCALE * 255); px[i + 1] = Math.round(127.5 + oy / SCALE * 255); px[i + 2] = 128; px[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
        const fid = `dsl${this.id_}_${ri}`;
        const f = document.createElementNS(NS, "filter");
        Object.entries({ id: fid, x: 0, y: 0, width: w, height: h, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" })
          .forEach(([a, v]) => f.setAttribute(a, v));
        const disp = (s, r) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="${r}"/>`;
        f.innerHTML = `<feImage href="${cv.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
          (DISP > 0
            ? disp(SCALE * (1 - k), "dr") + disp(SCALE, "dg") + disp(SCALE * (1 + k), "db") +
              `<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>
               <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>
               <feColorMatrix in="db" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>
               <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/>
               <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/>`
            : disp(SCALE, "d"));
        defs.appendChild(f); this._filters.push(f);

        const strip = document.createElement("div"); strip.className = "dl-strip"; strip.setAttribute("aria-hidden", "true");
        Object.assign(strip.style, { left: x0 + "px", top: y0 + "px", width: w + "px", height: h + "px", filter: `url(#${fid})` });
        const inner = document.createElement("div"); inner.className = "dl-inner";
        Object.assign(inner.style, { left: -x0 + "px", top: -y0 + "px", width: W + "px", height: H + "px", background: getComputedStyle(this).backgroundColor });
        const clone = this.main.cloneNode(true);
        clone.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
        clone.querySelectorAll("img").forEach(n => n.alt = "");
        inner.appendChild(clone); strip.appendChild(inner); this.appendChild(strip);
      });

      this.light(W, H);
      this.sync();
      this.dispatchEvent(new CustomEvent("ds-lens:built", { bubbles: true }));
    }

    // 빛: 빛 방향을 마주 보는 가장자리에 얇은 광택 (원본 실측: 가장자리 휘도 +8/255, 폭 ~50px)
    light() {
      const I = this.num("light-intensity", .8);
      if (I <= 0) return;
      const ang = this.num("light", -45) * Math.PI / 180;
      const L = [Math.cos(-ang), Math.sin(-ang)];
      [["right", [1, 0]], ["left", [-1, 0]], ["bottom", [0, 1]], ["top", [0, -1]]].forEach(([side, n]) => {
        const s = (n[0] * L[0] + n[1] * L[1]) * I;
        if (s <= .05) return;
        const a = (.04 * s).toFixed(4);
        const rim = document.createElement("div"); rim.className = "dl-rim";
        const vertical = side === "left" || side === "right";
        Object.assign(rim.style, vertical ? { top: 0, bottom: 0, width: "64px", [side]: 0 } : { left: 0, right: 0, height: "64px", [side]: 0 });
        const dir = { right: "to left", left: "to right", bottom: "to top", top: "to bottom" }[side];
        rim.style.background = `linear-gradient(${dir}, rgba(255,255,255,${a}) 0, rgba(255,255,255,${a * .75}) 16px, rgba(255,255,255,${a * .37}) 32px, transparent 60px)`;
        this.appendChild(rim);
      });
    }

    // 복제본의 CSS 애니메이션을 원본과 같은 시점으로
    sync() {
      const orig = this.main.getAnimations({ subtree: true });
      this.querySelectorAll(":scope > .dl-strip .dl-main").forEach(c => {
        c.getAnimations({ subtree: true }).forEach((a, i) => {
          const o = orig[i]; if (!o) return;
          a.currentTime = o.currentTime;
          if (o.playState === "paused") a.pause();
        });
      });
    }
  }
  customElements.define("ds-lens", DsLens);
})();
