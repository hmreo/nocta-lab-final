/* 글리프 엔진 — 발표자료 전체가 쓰는 다섯 글리프
   · GLY.set(색)        다섯 글리프 그림 [점, 십자, 엑스, 아령 둘, 안쪽이 평평한 아령 둘]  (글리프 비교 장 .gc-after 의 그림을 그대로 읽어 옴)
   · GLY.field(캔버스)   일렁이는 글리프 배경: 빛 띠가 휘며 흐르고, 밝은 곳일수록 글리프가 커지고 모양이 바뀜
                        1초에 8번만 바뀌어 뚝뚝 끊김 · 데이터가 기록되듯 블록이 켜졌다 꺼짐 · 몇 칸은 라임 · 글자·그림 뒤는 옅게
   · GLY.board(캔버스)   팀 소개 카드: 카드 한 장이 글리프 격자 화면. 상징(content.js G)은 또렷하게, 나머지는 은은하게 일렁임 */
window.GLY = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- 다섯 글리프 그림 ----------
  function paint(cr, cg, cb, PX = 96) {
    return [...document.getElementById("pages").content.querySelectorAll(".brand-gcmp .gc-after svg")].map(svg => {
      const box = +svg.getAttribute("viewBox").split(" ")[2], path = svg.querySelector("path");
      const s = document.createElement("canvas"); s.width = s.height = PX; const x = s.getContext("2d");
      x.fillStyle = `rgb(${cr},${cg},${cb})`; x.save(); x.scale(PX / box, PX / box);
      if (path) x.fill(new Path2D(path.getAttribute("d")));
      else { x.beginPath(); svg.querySelectorAll("circle").forEach(c => { const [a, b, r] = ["cx", "cy", "r"].map(k => +c.getAttribute(k)); x.moveTo(a + r, b); x.arc(a, b, r, 0, 7); }); x.fill(); }
      x.restore(); if (path) return s;
      // 원을 녹여 붙임 — 비교 장의 #bgoo 필터와 같은 계산 (흐림 4.2 → 알파 × 22 − 9)
      const img = x.getImageData(0, 0, PX, PX), sg = 4.2 * PX / box, R = Math.ceil(sg * 3), kn = []; let ks = 0;
      for (let d = -R; d <= R; d++) ks += kn[d + R] = Math.exp(-d * d / (2 * sg * sg));
      let A = new Float32Array(PX * PX), B = new Float32Array(PX * PX);
      for (let n = 0; n < A.length; n++) A[n] = img.data[n * 4 + 3] / 255;
      for (const st of [1, PX]) {
        for (let n = 0; n < A.length; n++) { const q = st === 1 ? n % PX : Math.floor(n / PX); let v = 0;
          for (let d = Math.max(-R, -q); d <= Math.min(R, PX - 1 - q); d++) v += A[n + d * st] * kn[d + R]; B[n] = v / ks; }
        [A, B] = [B, A];
      }
      for (let n = 0; n < A.length; n++) { img.data[n * 4] = cr; img.data[n * 4 + 1] = cg; img.data[n * 4 + 2] = cb; img.data[n * 4 + 3] = 255 * clamp(A[n] * 22 - 9); }
      x.putImageData(img, 0, 0); return s;
    });
  }
  const COLOR = { white: [237, 241, 250], ink: [205, 216, 245], mist: [147, 163, 214], blue: [58, 79, 181], lime: [200, 255, 0] }, made = {};
  const set = name => made[name] ||= paint(...COLOR[name]);
  window.NOCTA_GLYPHS = size => paint(255, 255, 255, size);      // brand-pix.js 가 마스크로 씀

  // ---------- 일렁임: 좌표를 두 번 휘게 한 뒤 빛 띠를 얹음 → 0(어두움)~1(밝음) ----------
  function liquid(x, y, t) {
    let u = x / 480, v = y / 480;
    for (let k = 1; k < 3; k++) { const a = u, b = v; u = a + .62 / k * Math.sin(b * 1.5 * k + t * .62 + k * 1.7); v = b + .56 / k * Math.cos(a * 1.35 * k - t * .5 + k * 2.3); }
    const band = .5 + .5 * Math.sin(u * 1.9 + v * 2.5 - t * .55), fold = .5 + .5 * Math.sin(u * 1.1 - v * 1.6 + t * .36);
    return ease(clamp((band * .72 + fold * .42 - .28) / .76));
  }
  const clock = now => still ? 8 : Math.floor(now / 125) / 8;

  // ---------- 그리는 순서: 모든 배경·타일을 한 번에, 1초에 30번 ----------
  const jobs = []; let last = 0;
  requestAnimationFrame(function tick(now) { requestAnimationFrame(tick); if (now - last < 30) return; last = now; for (const j of jobs) j(now); });
  const loop = fn => jobs.push(fn);

  /* run()   지금 그려야 하는지        level() 전체 밝기 0~1
     avoid() { soft: [[x0,y0,x1,y1]…] 뒤를 옅게 할 자리, hole: […] 아예 비울 자리 }     key() 값이 바뀌면 블록을 한꺼번에 켬
     floor   글자 뒤에 남길 밝기        */
  function field(cv, { W = 1848, H = 1008, gap = 36, run, level = () => 1, avoid = () => ({}), key = () => 0, floor = .26 }) {
    const ctx = cv.getContext("2d"), dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    const SIZE = gap * .75, cols = Math.ceil(W / gap), rows = Math.ceil(H / gap), ox = (W - (cols - 1) * gap) / 2, oy = (H - (rows - 1) * gap) / 2;
    const open = new Float32Array(cols * rows).fill(1), want = new Float32Array(cols * rows).fill(1);
    let show = 0, nextScan = 0, nextBlock = 0, blocks = [], page = null, live = false;
    const near = (q, x, y) => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - y, 0, y - q[3]));
    function scan() {
      const { soft = [], hole = [] } = avoid() || {};
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = ox + i * gap, y = oy + j * gap;
        if (hole.some(q => near(q, x, y) < 4)) { want[j * cols + i] = 0; continue; }
        const d = Math.min(1e4, ...soft.map(q => near(q, x, y)));
        want[j * cols + i] = mix(floor, 1, ease(clamp((d - 10) / 120))); }
    }
    function spawn(now, w8 = 0) {    // 데이터 블록: 왼쪽 위부터 한 칸씩 켜지고, 다 켜지면 같은 순서로 꺼짐
      const w = 3 + Math.floor(Math.random() * 9), h = 1 + Math.floor(Math.random() * 3);
      blocks.push({ i: Math.floor(Math.random() * (cols - w)), j: Math.floor(Math.random() * (rows - h)), w, h, t: now + w8 });
    }
    function written(i, j, now) {    // 0 = 꺼짐, 1 = 켜짐, 2 = 지금 쓰는 칸(라임)
      for (const b of blocks) {
        if (i < b.i || j < b.j || i >= b.i + b.w || j >= b.j + b.h) continue;
        const n = (j - b.j) * b.w + i - b.i, step = Math.floor((now - b.t) / 32), off = b.w * b.h + 8;
        if (step === n) return 2; if (step > n && step < n + off) return 1;
      }
      return 0;
    }
    loop(now => {
      if (!run()) { if (live) { live = false; show = 0; page = null; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); } return; }
      if (!live) { live = true; nextScan = 0; }
      if (now > nextScan) { scan(); nextScan = now + 250; }
      const k = key(); if (k !== page) { if (page !== null) { scan(); for (let q = 0; q < 6; q++) spawn(now, q * 90); } page = k; }
      if (now > nextBlock) { spawn(now); nextBlock = now + 500 + Math.random() * 1100; }
      blocks = blocks.filter(b => now - b.t < 4000);
      show += (level() - show) * .14;
      const t = clock(now), beat = Math.floor(t * 2), ink = set("ink"), lime = set("lime");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (show < .01) return;
      for (let j = 0, n = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
        open[n] += (want[n] - open[n]) * .2; const o = open[n]; if (o < .02) continue;
        const x = ox + i * gap, y = oy + j * gap; let L = liquid(x, y, t) * o; const wr = still ? 0 : written(i, j, now); if (wr) L = Math.max(L, (wr > 1 ? 1 : .8) * o);
        const g = L < .06 ? 0 : Math.min(5, Math.ceil(L * 5)), size = g ? SIZE * (.5 + .5 * L) : gap / 4, a = show * (.06 * (.25 + .75 * o) + .25 * L);
        if (a < .012) continue;
        const on = wr > 1 || g > 1 && hash(n + 7, beat) > .985;      // 라임으로 켜지는 칸
        ctx.globalAlpha = on ? a + .2 * show : a;
        ctx.drawImage((on ? lime : ink)[Math.max(0, g - 1)], x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    });
  }

  // ---------- 글리프 격자 화면 (팀 소개 카드) ----------
  // 상징 글자: L 라임 큰 점 · l 라임 작은 점 · O 큰 글리프 · o 중간 · : 작은 점
  const MARK = { L: [0, 1.5, "lime"], l: [0, .62, "lime"], O: [4, 1, "white"], o: [2, .86, "white"], ":": [0, .8, "white"] };
  function board(cv, sym, { W, H, P = 20, x0 = 8, y0 = 8, c0 = 2, r0 = 2, seaX = 0, seaY = 0, calmY = 1e4, calmX = 1e4, sea = 1, seaA = 1 }) {
    const ctx = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    const cols = Math.ceil((W - x0) / P), rows = Math.ceil((H - y0) / P); let cells = [], at = new Map(), seen = -1;
    function load(g) { cells = []; at = new Map(); seen = -1;
      g.forEach((row, r) => [...row].forEach((ch, c) => { const m = MARK[ch]; if (!m) return; const i = c0 + c, j = r0 + r, q = { i, j, x: x0 + i * P, y: y0 + j * P, k: m[0], s: P * m[1], col: m[2] }; cells.push(q); at.set(j * 1000 + i, q); })); }
    load(sym);
    return { load, get cells() { return cells; },
      draw(now, hv = null, dim = 1) {
        const t = clock(now), hot = hv && hv.h > .02 ? hv.h : 0; if (!hot && seen === t + dim) return; seen = hot ? -1 : t + dim;
        const ink = set("ink"), px = hot ? hv.px / 100 * W : 0, py = hot ? hv.py / 100 * H : 0, sweep = still ? -9 : t * 11 % 64, beat = Math.floor(t * 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          if (at.has(j * 1000 + i)) continue;
          const x = x0 + i * P, y = y0 + j * P, q = hot ? Math.max(0, 1 - Math.hypot(x - px, y - py) / 130) * hot : 0;
          let L = Math.max(liquid(seaX + x, seaY + y, t) * sea, q); const quiet = y > calmY && x < calmX ? .3 : 1;
          if (L < .1) continue;
          const g = Math.min(4, Math.ceil(L * 5) - 1), s = P * (.36 + .5 * L);
          ctx.globalAlpha = dim * quiet * Math.min(1, seaA * (.04 + .17 * L) + .55 * q); ctx.drawImage(ink[g], x - s / 2, y - s / 2, s, s);
        }
        cells.forEach((c, n) => {        // 상징: 왼쪽에서 오른쪽으로 데이터가 지나가며 글리프가 바뀜
          const hit = Math.abs(c.i + c.j * .6 - sweep) < 1.3, odd = hash(n + 3, beat) > .95, lit = c.col === "lime";
          const k = lit ? c.k : hit ? Math.floor(hash(n, t) * 5) : odd ? Math.max(0, c.k - 1 - Math.floor(hash(n, beat) * 2)) : c.k;
          ctx.globalAlpha = dim * (hit && !lit ? .62 : 1); ctx.drawImage(set(c.col)[k], c.x - c.s / 2, c.y - c.s / 2, c.s, c.s);
        });
        ctx.globalAlpha = 1;
      } };
  }
  return { set, field, board, loop, hash, still, liquid };
})();

/* 타일을 열었을 때의 배경 (팀 발표 타일: WHY SLEEP · WHY NOT · NOCTA LAB) — 브랜드 첫 장(로고)에는 그리지 않음 */
(() => {
  const sheet = document.getElementById("sheet"), sc = document.getElementById("sc"), cv = sc?.querySelector(".bk-glyphs"); if (!cv) return;
  const W = 1848;
  const TEXT = ".b-sub, .hr-en, .hr-ko, .hr-f, .ty-head, .ty-display, .ty-weights, .hx, .sub, .kicker, .why-lead, .why-quote, .t-small, .gen-lab";
  const BOX = TEXT + ", .bl, .bl-tag, .cmp-row, .brand-gcmp figure, .gp-svg, .cs-bar, .ph, .qr, .dm-qr p, .g, .lchart, .gbar, .arow, .goods, .why-day, .why-definition, .why-orbit, .why-persona-photo, .why-persona, .why-swot article, .why-bridge li, .why-products";
  const panes = () => [...sc.querySelectorAll(".track > .pane")], page = () => panes().findIndex(p => p.classList.contains("is-on"));
  const brand = () => sheet.dataset.section === "brand";
  GLY.field(cv, { floor: .2,
    run: () => sheet.hasAttribute("data-team") && sheet.classList.contains("show"),
    level: () => brand() ? (page() > 0 ? 1 : 0) : .85,
    key: () => sheet.dataset.section + page(),
    avoid() {
      const b = sc.getBoundingClientRect(), z = b.width / W; if (!z) return null;
      const rel = q => [(q.left - b.left) / z, (q.top - b.top) / z, (q.right - b.left) / z, (q.bottom - b.top) / z];
      const els = [...sc.querySelectorAll(".sh-head > *")], pane = panes()[page()]; if (pane) els.push(...pane.querySelectorAll(BOX));
      const soft = els.map(e => { if (!e.matches(TEXT)) return rel(e.getBoundingClientRect());
        const r = document.createRange(); r.selectNodeContents(e); const g = r.getBoundingClientRect(); return rel(g.width ? g : e.getBoundingClientRect()); });
      const f = pane?.querySelector(".gp-field")?.getBoundingClientRect();      // 조작하는 글리프 격자 자리는 완전히 비움
      return { soft, hole: f ? [rel({ left: f.left - 24 * z, right: f.right + 24 * z, top: f.top - 24 * z, bottom: f.bottom + 24 * z })] : [] };
    } });
})();
