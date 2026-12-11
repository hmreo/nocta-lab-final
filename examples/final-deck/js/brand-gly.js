/* 브랜드(NOCTA LAB) 넷째 장 — 글리프 원리
   왼쪽: 점(원) 다섯 개가 자리를 옮기며 글리프 다섯 개(비교 장과 같은 모양)로 차례차례 바뀜 (라임 = 점의 중심)
   오른쪽: 마우스가 가까운 칸일수록 글리프가 커지고 모양이 바뀜 · 누르면 물결이 퍼짐 · 마우스가 쉬면 혼자 돌아다님 */
(() => {
  const sheet = document.getElementById("sheet"), track = document.getElementById("track");
  if (!sheet || !track) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = v => Math.max(0, Math.min(1, v)), NS = "http://www.w3.org/2000/svg";

  // 다섯 글리프의 뼈대: 점 다섯 개의 자리 [x, y, 반지름]
  const C = r => [50, 50, r];
  const BONES = [
    [C(17), C(0), C(0), C(0), C(0)],                                                                    // 점
    [C(14), [50, 24, 11], [24, 50, 11], [76, 50, 11], [50, 76, 11]],                                    // 십자
    [C(13), [30, 30, 11], [30, 70, 11], [70, 30, 11], [70, 70, 11]],                                    // 엑스
    [C(0), [27.5, 30.6, 18.1], [26.3, 69.5, 18], [73.5, 30.6, 18.1], [72.7, 69.5, 18]],                 // 아령 둘
    [C(0), [26.7, 30.4, 18.2], [26.7, 69.7, 18.2], [73.3, 30.4, 18.2], [73.3, 69.7, 18.2]],             // 안쪽이 평평한 아령 둘
  ];
  const MORPH = 520, HOLD = 1150, STEP = MORPH + HOLD;
  const spring = t => 1 - Math.exp(-6.2 * t) * Math.cos(7.5 * t);

  // 실제 글리프 그림에서 '가장자리까지의 거리' 지도를 떠서, 두 지도 사이를 오가며 모양을 녹임 (머물 때는 원본과 똑같음)
  const SRC = 200, N = 101, big2 = 1e6;
  let maps = null;
  function edt(f) {                  // 거리 변환 (Felzenszwalb)
    const v = new Int32Array(SRC), z = new Float64Array(SRC + 1), line = new Float64Array(SRC), out = new Float64Array(SRC);
    const run = () => { let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9;
      for (let q = 1; q < SRC; q++) { let s; while ((s = (line[q] + q * q - line[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--; k++; v[k] = q; z[k] = s; z[k + 1] = 1e9; }
      for (let q = k = 0; q < SRC; q++) { while (z[k + 1] < q) k++; out[q] = (q - v[k]) ** 2 + line[v[k]]; } };
    for (let x = 0; x < SRC; x++) { for (let y = 0; y < SRC; y++) line[y] = f[y * SRC + x]; run(); for (let y = 0; y < SRC; y++) f[y * SRC + x] = out[y]; }
    for (let y = 0; y < SRC; y++) { for (let x = 0; x < SRC; x++) line[x] = f[y * SRC + x]; run(); for (let x = 0; x < SRC; x++) f[y * SRC + x] = out[x]; }
    return f;
  }
  function measure() {
    maps = window.NOCTA_GLYPHS(SRC).map(c => {
      const d = c.getContext("2d").getImageData(0, 0, SRC, SRC).data, inn = new Float64Array(SRC * SRC), outt = new Float64Array(SRC * SRC);
      for (let n = 0; n < inn.length; n++) { const a = d[n * 4 + 3] / 255; inn[n] = a >= 1 ? big2 : a <= 0 ? 0 : Math.max(0, a - .5) ** 2; outt[n] = a >= 1 ? 0 : a <= 0 ? big2 : Math.max(0, .5 - a) ** 2; }
      edt(inn); edt(outt);
      const at = (x, y) => { x = Math.max(0, Math.min(SRC - 1, x)); y = Math.max(0, Math.min(SRC - 1, y)); const n = y * SRC + x; return Math.sqrt(inn[n]) - Math.sqrt(outt[n]); };
      const m = new Float32Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) m[j * N + i] = (at(i * 2 - 1, j * 2 - 1) + at(i * 2, j * 2 - 1) + at(i * 2 - 1, j * 2) + at(i * 2, j * 2)) / 4;
      return m;
    });
  }
  function outline(a, b, f) {        // 거리 0 인 선을 따라 윤곽을 그림 (칸마다 안쪽 조각을 이어 붙임)
    let d = "";
    const val = n => a[n] + (b[n] - a[n]) * f;
    for (let j = 0; j < N - 1; j++) {
      let from = -1;
      for (let i = 0; i < N - 1; i++) {
        const n = j * N + i, p = [val(n), val(n + 1), val(n + N + 1), val(n + N)], ins = p.map(v => v > 0);
        const full = ins[0] && ins[1] && ins[2] && ins[3];
        if (full && from < 0) from = i;
        if (!full && from >= 0) { d += `M${from} ${j}H${i}V${j + 1.02}H${from}Z`; from = -1; }
        if (full || !ins.includes(true)) continue;
        const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
        for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; if (ins[k]) pts.push(P[k]);
          if (ins[k] !== ins[q]) { const t = p[k] / (p[k] - p[q]); pts.push([P[k][0] + (P[q][0] - P[k][0]) * t, P[k][1] + (P[q][1] - P[k][1]) * t]); } }
        d += "M" + pts.map(q => q[0].toFixed(2) + " " + q[1].toFixed(2)).join("L") + "Z";
      }
    }
    return d;
  }

  const GAP = 72, COLS = 12, ROWS = 11, FW = GAP * COLS, FH = GAP * ROWS;
  let pane = null, parts = null, raf = 0, t0 = 0, ivory = null, lime = null, last = 0;
  let mouse = null, moved = -1e9, rings = [], level = new Float32Array(COLS * ROWS);
  const tint = (src, color) => src.map(s => { const c = document.createElement("canvas"); c.width = s.width; c.height = s.height; const x = c.getContext("2d");
    x.drawImage(s, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; });
  const el = (tag, attr, parent) => { const n = document.createElementNS(NS, tag); for (const k in attr) n.setAttribute(k, attr[k]); parent.appendChild(n); return n; };

  function setup(p) {
    if (!ivory) { const g = window.NOCTA_GLYPHS(); ivory = tint(g, "#EDF1FA"); lime = tint(g, "#C8FF00"); }
    if (!maps) measure();
    const svg = p.querySelector(".gp-svg"), cv = p.querySelector(".gp-field"), dpr = Math.min(1.5, devicePixelRatio || 1);
    svg.textContent = "";
    const grid = el("g", { fill: "#EDF1FA", opacity: .2 }, svg);
    for (let y = 0; y <= 10; y++) for (let x = 0; x <= 10; x++) el("circle", { cx: x * 10, cy: y * 10, r: .35 }, grid);
    const shape = el("path", { fill: "#EDF1FA", stroke: "#EDF1FA", "stroke-width": .12 }, svg), dots = el("g", { fill: "#C8FF00" }, svg);
    cv.width = FW * dpr; cv.height = FH * dpr;
    const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    parts = { cv, ctx, shape, shown: "", dot: BONES[0].map(() => el("rect", { width: 1.6, height: 1.6 }, dots)) };
    level.fill(0); rings = []; mouse = null; moved = -1e9; last = 0; t0 = performance.now();
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * FW, y: (e.clientY - r.top) / r.height * FH }; };
    p.onpointermove = e => { mouse = at(e); moved = performance.now(); };
    p.onpointerdown = e => { const q = at(e); if (q.x > -40 && q.x < FW + 40) { rings.push({ ...q, t: performance.now() }); mouse = q; moved = performance.now(); } };
  }

  function big(ms) {
    const n = Math.floor(ms / STEP), t = ms - n * STEP, L = BONES.length, k = n % L, prev = n ? (k + L - 1) % L : k, hold = t >= MORPH;
    const f = hold ? 1 : spring(t / MORPH), key = hold ? "k" + k : "";
    if (!hold || parts.shown !== key) parts.shape.setAttribute("d", outline(maps[prev], maps[k], f));
    parts.shown = key;
    BONES[k].forEach((q, i) => { const [x, y, r] = q.map((v, c) => BONES[prev][i][c] + (v - BONES[prev][i][c]) * f);
      parts.dot[i].setAttribute("x", x - .8); parts.dot[i].setAttribute("y", y - .8); parts.dot[i].style.opacity = r > .5 ? 1 : 0; });
  }

  function field(now) {
    const ms = now - t0, idle = now - moved > 2200;
    const p = idle ? { x: FW * (.5 + .36 * Math.sin(ms / 1900)), y: FH * (.5 + .36 * Math.sin(ms / 1270 + .9)) } : mouse;
    const { ctx } = parts; ctx.clearRect(0, 0, FW, FH);
    rings = rings.filter(q => now - q.t < 1600);
    let near = -1, best = 1e9;
    for (let n = 0; n < COLS * ROWS; n++) { const d = Math.hypot((n % COLS + .5) * GAP - p.x, (Math.floor(n / COLS) + .5) * GAP - p.y); if (d < best) { best = d; near = n; } }
    for (let n = 0; n < COLS * ROWS; n++) {
      const x = (n % COLS + .5) * GAP, y = (Math.floor(n / COLS) + .5) * GAP;
      let want = clamp(1 - Math.hypot(x - p.x, y - p.y) / 330);
      for (const q of rings) want = Math.max(want, clamp(1 - Math.abs(Math.hypot(x - q.x, y - q.y) - (now - q.t) * .62) / 80) * (1 - (now - q.t) / 1600));
      level[n] += (want - level[n]) * (want > level[n] ? .7 : .22);                       // 빨리 켜지고 천천히 꺼짐 → 꼬리가 남음
      const L = level[n], g = L < .08 ? 0 : Math.min(4, Math.floor(L * 5)), size = 12 + (L > .08 ? 8 : 0) + 48 * L;
      const hot = n === near && best < GAP, set = hot ? lime : ivory;
      ctx.globalAlpha = hot ? 1 : .22 + .78 * clamp(L * 2.4);
      ctx.drawImage(set[g], x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    big(Math.max(0, now - t0));
    if (now - last > 50) { last = now; field(now); }      // 1초에 20번 — 뚝뚝 끊기는 느낌
  }
  function check() {
    const p = sheet.dataset.section === "brand" ? track.querySelector(":scope > .brand-gprin.is-on") : null;
    if (p === pane) return; pane = p;
    cancelAnimationFrame(raf); raf = 0;
    if (!p) return;
    setup(p);
    if (still) { big(STEP * 2 - 1); field(performance.now() + 1); return; }
    raf = requestAnimationFrame(frame);
  }
  // 머리표(css .gb)로 쓸 글리프 그림: --gb1(점) ~ --gb5(가장 중요)
  window.NOCTA_GLYPHS(192).forEach((c, i) => document.documentElement.style.setProperty("--gb" + (i + 1), `url(${c.toDataURL()})`));
  (window.requestIdleCallback || setTimeout)(() => { if (!maps) measure(); });   // 장을 열 때 끊기지 않게 미리 계산
  const mo = new MutationObserver(check);
  mo.observe(track, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  mo.observe(sheet, { attributes: true, attributeFilter: ["data-section"] });
})();
