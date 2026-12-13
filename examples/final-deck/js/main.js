/* NOCTA LAB 최종발표 — 엔진 (히어로 연출 · 타일→시트 스프링 · 호버 · 멤버 패널)
   내용은 content.js, 발표 페이지는 index.html 의 <template id="pages"> 에서 고친다. */
(() => {
  const $ = s => document.querySelector(s), stage = $("#stage");
  Lab.fit(stage);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const fitK = () => parseFloat(getComputedStyle(stage).getPropertyValue("--fit")) || 1;
  const rectOf = el => { const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(), k = fitK(); return { x: (a.left - b.left) / k, y: (a.top - b.top) / k, w: a.width / k, h: a.height / k }; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- 도트 글리프 (NOCTA 제품 로고 디자인 시스템) ----------
  // 내용(G · AURA · SECTIONS · NOTI)은 content.js 에 있다
  const { G, AURA, SECTIONS, NOTI, MORNING } = window.NOCTA;
  const DOT = 10;   // 로고 도트(파티클)의 지름
  // 타일 색을 조금 차분하게: AURA 색을 남회색(#2a2f63) 쪽으로 30% 섞는다 (시트 배경도 같은 색을 써서 열릴 때 이어짐)
  const mute = (h, t = .3) => { const n = parseInt(h.slice(1), 16), m = [42, 47, 99];
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (m[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  for (const k in AURA) AURA[k] = AURA[k].map(c => mute(c));
  SECTIONS.forEach(s => { const [a, b, c] = AURA[s.k]; s.bg = `radial-gradient(70% 80% at 15% 110%, ${a}aa, transparent 60%), radial-gradient(60% 70% at 95% 100%, ${b}99, transparent 60%), radial-gradient(50% 50% at 60% 0%, ${c}55, transparent 70%), #0c0e34`; });
  const tpl = $("#pages").content;
  SECTIONS.forEach((s, i) => {
    const html = `<article class="tile" style="--i:${i};--c1:${AURA[s.k][0]}" data-k="${s.k}" data-v="${s.v}"><div class="aura"><i></i><i></i><i></i><i></i></div><div class="core"></div><div class="frost"></div>
      <div class="gly"></div><div class="eblur"></div><div class="tx"><h3>${s.name}</h3><p>${s.desc}</p></div></article>`;
    (s.row === "team" ? $("#gTeam") : $("#gItem")).insertAdjacentHTML("beforeend", html);
    s.pages = [...tpl.querySelector(`[data-k="${s.k}"]`).children];
  });
  const tiles = [...document.querySelectorAll(".tile")];
  // 타일 = 색이 살아 움직이는 빛 + 그 뒤에 크게 깔린 도트 상징 (L 라임 점 · O 큰 점 · o 중간 점 · : 작은 점). cells = 오프닝에서 로고 도트가 내려앉을 자리
  const TW = (1920 - 144 - 64) / 3, TH = 396, DOTR = { L: 5, l: 3, O: 5, o: 3.7, ":": 2.4 };
  function boardOf(s, i) {
    const g = G[s.k], gap = 13, w = Math.max(...g.map(r => r.length)) * gap, h = g.length * gap, z = Math.min(2.5, TW * .92 / w, TH * .98 / h), cells = []; let svg = "";
    g.forEach((row, r) => [...row].forEach((ch, c) => { const rad = DOTR[ch]; if (!rad) return;
      const lime = ch === "L" || ch === "l", x = (c + .5) * gap, y = (r + .5) * gap;
      svg += `<circle${ch === ":" ? ' opacity=".55"' : ` class="on" style="--d:${(c * .22 + r * .08).toFixed(2)}s"`} cx="${x}" cy="${y}" r="${rad}" fill="${lime ? "#C8FF00" : "#E9E8F6"}"/>`;
      cells.push({ x: (TW - w * z) / 2 + x * z, y: (TH - h * z) / 2 + y * z, s: rad * 2 * z, col: lime ? "lime" : "white" }); }));
    tiles[i].querySelector(".gly").innerHTML = `<svg width="${w * z}" height="${h * z}" viewBox="0 0 ${w} ${h}">${svg}</svg>`;
    return { cells };
  }
  const boards = SECTIONS.map(boardOf);

  // ======================= 파티클 (전부 같은 지름 DOT의 원) =======================
  const fx = $("#fx"), ctx = fx.getContext("2d"); const DPR = Math.min(2, devicePixelRatio || 1); fx.width = 1920 * DPR; fx.height = 1080 * DPR; ctx.scale(DPR, DPR);
  const SPR = {}; const spr = c => SPR[c] || (SPR[c] = Lab.Dots.sprite(c, DPR, 48));
  let P = [], fxOn = false;
  function sampleRect(r, step, col) { const out = []; for (let y = r.y + step / 2; y < r.y + r.h; y += step) for (let x = r.x + step / 2; x < r.x + r.w; x += step) out.push({ x, y, c: col }); return out; }
  function moveTo(targets, { dur = 1200, spread = 500, ease = u => 1 - Math.pow(1 - u, 4), order } = {}) {
    const now = performance.now();
    while (P.length < targets.length) { const s0 = P[(Math.random() * P.length) | 0] || { x: 960, y: 540, c: "#fff", s: DOT }; P.push({ ...s0, a: 0 }); }
    P.forEach((p, i) => {
      const t = targets[i % targets.length], extra = i >= targets.length;
      Object.assign(p, { fx: p.x, fy: p.y, tx: t.x, ty: t.y, t0: now + (order ? order(p, t) : Math.random() * spread), dur, ease, fa: p.a ?? 1, ta: extra ? 0 : 1, fs: p.s, ts: t.s || DOT, fc: p.c, tc: t.c || p.c });
    });
  }
  const isLime = c => /^#c8ff00$|rgb\(20\d, ?25\d, ?[0-3]?\d\)/i.test(c || ""), inkOf = c => GLY.set(isLime(c) ? "lime" : "white");
  // ---------- 글리프 장막: 화면을 40px 칸으로 나눠 글리프가 칸칸이 덮거나(cover · end) 깨지며 흩어져 로고의 달이 됨(logo). 원 없이 글리프와 글리치로만 ----------
  //   1초에 16번만 바뀌고, 줄(밴드)이 통째로 옆으로 찢어짐
  const VC = 40, VN = [];
  for (let j = 0; j < 27; j++) for (let i = 0; i < 48; i++) { const x = i * VC + VC / 2, y = j * VC + VC / 2, h = GLY.hash, edge = Math.max(Math.abs(x - 960) / 960, Math.abs(y - 540) / 540);
    VN.push({ x, y, j, inn: .65 * h(Math.floor(i / 6) + 3, Math.floor(j / 2) + 9) + .35 * h(i * 3.1, j + 7),                      // 여기저기 덩어리로
      out: .6 * (1 - edge) + .28 * h(Math.floor(i / 4) + 1, Math.floor(j / 2) + 30) + .12 * h(i + 5, j * 2.7) }); }              // 바깥 덩어리부터
  let veil = null, veilF = -1;
  const veilOn = (mode, dur, more = {}) => { veil = { mode, dur, t0: performance.now(), ...more }; veilF = -1; fxStart(); };
  function drawVeil(now, f) {
    const { mode, t0, dur, parts, dot } = veil, u = (now - t0) / dur, h = GLY.hash, calm = mode === "end" && u > 1.15, lim = GLY.set("lime"), wht = GLY.set("white");
    const inks = [wht, GLY.set("ink"), GLY.set("mist"), GLY.set("blue")], slow = Math.floor(f / 3);
    VN.forEach((c, n) => {
      const k = mode === "logo" ? c.out - u * 1.6 : u * 1.08 - (mode === "end" ? c.out : c.inn); if (k < 0) return;
      const band = calm ? 0 : h(c.j >> 1, f), x = c.x + (band > .84 ? Math.round((h(c.j >> 1, f + 9) - .5) * 8) * VC : 0), fresh = k < .13 && !calm;
      ctx.globalAlpha = 1; ctx.fillStyle = "#040825"; ctx.fillRect(c.x - 20, c.y - 20, 40.5, 40.5);
      if (dot && Math.hypot(c.x - dot.x, c.y - dot.y) < 48) return;
      if (fresh) { const big = h(n, f); ctx.globalAlpha = .95; const z = VC * (.55 + .45 * big); ctx.drawImage((h(n, f + 3) > .55 ? lim : wht)[Math.floor(big * 5)], x - z / 2, c.y - z / 2, z, z); return; }
      const L0 = GLY.liquid(c.x, c.y, f * .062), L = mode === "end" ? .34 + .66 * L0 : L0, hot = h(n + 1, slow) > .975, wild = !calm && h(n, f + 5) > .7, z = VC * (.42 + .46 * L);
      ctx.globalAlpha = hot ? .95 : .22 + .62 * L;
      ctx.drawImage((hot ? lim : inks[Math.floor(h(n, 2) * 4)])[wild ? Math.floor(h(n, f) * 5) : Math.min(4, Math.floor(L * 5))], x - z / 2, c.y - z / 2, z, z);
    });
    if (dot) { const z = dot.s * (1 + .08 * Math.sin(f * .16)); ctx.globalAlpha = 1; ctx.fillStyle = "#C8FF00"; ctx.beginPath(); ctx.arc(dot.x, dot.y, z / 2, 0, 7); ctx.fill(); }
    parts?.forEach((p, n) => {            // 흩어진 글리프가 칸 단위로 튀어 달의 도트 자리로
      const v = clamp((u - p.d) / .5, 0, 1), e = v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; let x = p.x, y = p.y;
      if (v < 1) { const kick = h(n, f) > .86 ? Math.round((h(n, f + 1) - .5) * 4) * 40 * (1 - e) : 0; x = Math.round(lerp(p.sx, p.x, e) / 10) * 10 + kick; y = Math.round(lerp(p.sy, p.y, e) / 10) * 10; }
      const z = v < 1 ? lerp(30, p.s * 1.7, e) : p.s * 1.25; ctx.globalAlpha = v >= 1 && h(n, f + 2) > .9 ? .25 : 1;
      ctx.drawImage((p.lime || v < 1 && h(n, slow) > .8 ? lim : wht)[v < 1 || h(n, f) > .8 ? Math.floor(h(n, f + 4) * 5) : 0], x - z / 2, y - z / 2, z, z);
    });
    ctx.globalAlpha = 1;
  }
  function fxLoop(now) {
    const f = Math.floor(now / 62);
    if (veil) { if (f !== veilF) { veilF = f; ctx.clearRect(0, 0, 1920, 1080); drawVeil(now, f); } if (fxOn) requestAnimationFrame(fxLoop); return; }
    ctx.clearRect(0, 0, 1920, 1080);
    P.forEach((p, n) => {
      let u = 0;
      if (p.t0 != null) { u = clamp((now - p.t0) / p.dur, 0, 1); const e = p.ease(u); p.x = lerp(p.fx, p.tx, e); p.y = lerp(p.fy, p.ty, e); p.a = lerp(p.fa, p.ta, u); p.s = lerp(p.fs, p.ts, e); if (u > .5) p.c = p.tc; }
      if (p.fd) p.a = p.fa0 * Math.max(0, 1 - (now - p.fd) / 450);   // 타일의 글리프로 넘겨줄 때 서서히 사라짐
      if (p.a <= .01) return;
      const im = u > .12 && u < .9 ? inkOf(p.c)[Math.floor(GLY.hash(n, f) * 5)] : spr(p.c), z = p.s * (u > .12 && u < .9 ? 1.3 : 1);   // 날아가는 동안 글리프가 뒤죽박죽
      ctx.globalAlpha = p.a; ctx.drawImage(im, p.x - z / 2, p.y - z / 2, z, z);
    });
    ctx.globalAlpha = 1;
    if (fxOn) requestAnimationFrame(fxLoop);
  }
  const fxStop = () => { fxOn = false; P = []; veil = null; ctx.clearRect(0, 0, 1920, 1080); };
  const fxStart = () => { if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); } };

  // ---------- 로고 PNG → 도트 중심 좌표 (덩어리 찾기) ----------
  // LOGO.pts = 최종 자리(전체 로고가 화면 가운데, 라임 점 높이 = 540) · isMark = 초승달 마크 도트인지
  // dx = 마크만 화면 가운데에 둘 때 옮기는 거리 (라임 점이 정확히 960,540) · cutX = 마크와 글자 경계
  const LOGO = { pts: null, isMark: null, dx: 0, cutX: 0 };
  function readLogo() {
    const img = $("#logoImg"); if (!img.naturalWidth) return;
    const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
    // 가장자리 반투명 픽셀(ALPHA 미만)은 빼고 덩어리를 찾아야 붙어 있는 도트가 한 덩어리로 뭉개지지 않는다
    const ALPHA = 215, GROW = 1.12;   // GROW: 빠진 가장자리만큼 점 지름 보정
    const x = c.getContext("2d"); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h).data, seen = new Uint8Array(w * h), blobs = [];
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || d[i * 4 + 3] < ALPHA) continue;
      const st = [i]; seen[i] = 1; let sx = 0, sy = 0, n = 0, r = 0, g = 0, b = 0;
      while (st.length) { const q = st.pop(), qx = q % w, qy = (q / w) | 0; sx += qx; sy += qy; n++; r += d[q * 4]; g += d[q * 4 + 1]; b += d[q * 4 + 2];
        for (const nq of [q + 1, q - 1, q + w, q - w]) if (nq >= 0 && nq < w * h && !seen[nq] && d[nq * 4 + 3] >= ALPHA && Math.abs((nq % w) - qx) <= 1) { seen[nq] = 1; st.push(nq); } }
      if (n > 4) blobs.push({ x: sx / n, y: sy / n, n, c: `rgb(${(r / n) | 0},${(g / n) | 0},${(b / n) | 0})` });
    }
    const med = blobs.map(b => b.n).sort((a, b) => a - b)[blobs.length >> 1], diam = 2 * Math.sqrt(med / Math.PI);
    // 라임 점 찾기 = 라임색 덩어리 중 가장 왼쪽 것 (달 안의 점. NOCTA 글자도 라임이라 '가장 라임다운 것'으로 고르면 N을 집는다)
    const limeLike = b => { const [r, g, bl] = b.c.match(/\d+/g).map(Number); return g > 170 && bl < 120 && g - bl > 110; };
    const lime = blobs.filter(limeLike).reduce((m, b) => b.x < m.x ? b : m);
    // 마크와 글자의 경계 = 라임색 글자(NOCTA) 픽셀이 처음 나오는 x 에서 도트 반 칸 왼쪽
    //   (덩어리 중심이 아니라 픽셀을 직접 훑어서, N 첫 획의 실제 왼쪽 가장자리를 찾음)
    let firstLetter = w;
    for (let x = Math.ceil(lime.x + diam * 1.5); x < w && firstLetter === w; x++) for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4; if (d[i + 3] > 100 && d[i + 1] > 170 && d[i + 2] < 110 && d[i + 1] - d[i + 2] > 110) { firstLetter = x; break; } }
    const cut = firstLetter - diam * .45;
    const k = DOT / diam, W = w * k, H = h * k, ox = 960 - W / 2, oy = 540 - lime.y * k;   // 로고 도트 지름 = DOT, 라임 점 높이 = 화면 중심
    LOGO.pts = blobs.map(b => ({ x: ox + b.x * k, y: oy + b.y * k, c: b.c, s: 2 * Math.sqrt(b.n / Math.PI) * k * GROW }));
    LOGO.isMark = blobs.map(b => b.x < cut);
    LOGO.dx = 960 - (ox + lime.x * k); LOGO.cutX = ox + cut * k;
    LOGO.limeS = 2 * Math.sqrt(lime.n / Math.PI) * k * GROW;   // 로고 라임 점 지름 = 심박 점의 평상시 지름
    const box = { left: ox + "px", top: oy + "px", width: W + "px", height: H + "px" };
    Object.assign(img.style, box);
    $("#tagline").style.top = (oy + H + 52) + "px";
    // NOCTA LAB 타일 로고 = 실제 로고 PNG의 달 도트를 격자로 옮긴 것 (라임 점 위치까지 원본과 같음)
    {
      const mk = blobs.filter(b => b.x < cut), maxN = Math.max(...mk.map(b => b.n));
      const big = mk.filter(b => b.n > maxN * .12);                       // 아주 작은 격자 점은 버림
      const nn = big.map(a => Math.min(...big.filter(b => b !== a).map(b => Math.hypot(a.x - b.x, a.y - b.y)))).sort((a, b) => a - b);
      const pitch = nn[nn.length >> 1], x0 = Math.min(...big.map(b => b.x)), y0 = Math.min(...big.map(b => b.y));
      const cells = {}; let C = 0, Rw = 0;
      big.forEach(b => { const c = Math.round((b.x - x0) / pitch), r = Math.round((b.y - y0) / pitch); C = Math.max(C, c); Rw = Math.max(Rw, r);
        (cells[r] ||= {})[c] = b === lime ? "L" : b.n > maxN * .55 ? "O" : b.n > maxN * .28 ? "o" : ":"; });
      const lc = Math.round((lime.x - x0) / pitch), lr = Math.round((lime.y - y0) / pitch);
      for (let r = lr - 2; r <= lr + 2; r++) for (let c = lc - 2; c <= lc + 2; c++) { const d = Math.hypot(c - lc, r - lr); if (d > .5 && d < 1.6 && r >= 0 && !cells[r]?.[c]) { (cells[r] ||= {})[c] = "l"; C = Math.max(C, c); } }
      G.brand = Array.from({ length: Rw + 1 }, (_, r) => Array.from({ length: C + 1 }, (_, c) => cells[r]?.[c] || " ").join(""));
      const bi = SECTIONS.findIndex(s => s.k === "brand"); boards[bi] = boardOf(SECTIONS[bi], bi);
    }
  }
  // ---------- 로고 생성 모션 (오프닝 + 브랜드 타일 첫 장이 같은 모션을 씀) ----------
  // 고화질 SVG(assets/nocta_lab_logo.svg)의 원을 그대로 그림. 흐린 배경 격자 점(fill-opacity 있는 원)은 뺌
  // 점마다 등장 시각(--d): 라임 점 두근두근(브랜드: CSS .bl-dot / 오프닝: 심박 점) → 주변 작은 라임 도트가 방사형으로
  //   → 달이 라임 점에서 가까운 순서로 번짐 → 3.7s에 로고가 제자리로 이동하며 글자가 왼쪽(N)부터 써짐
  // 오프닝은 심박이 두근거림을 대신하므로 --sk(1.7s)만큼 앞당겨 재생 (css .op-logo)
  const OP_SP = .5;   // 오프닝 로고 생성 속도 배율 (css .op-logo --sp 와 같은 값, 작을수록 빠름)
  const BLOGO = (async function buildLogoSVG() {
    const svg = new DOMParser().parseFromString(await (await fetch("assets/nocta_lab_logo.svg?v=" + (window.V || Date.now()))).text(), "image/svg+xml");
    const [, , w, h] = svg.documentElement.getAttribute("viewBox").split(/\s+/).map(Number), CUT = 160;
    const dots = [...svg.querySelectorAll("circle")].filter(c => !c.hasAttribute("fill-opacity"))
      .map(c => ({ x: +c.getAttribute("cx"), y: +c.getAttribute("cy"), r: +c.getAttribute("r"), f: c.getAttribute("fill") }));
    const lime = dots.find(d => d.x < CUT && d.f.toUpperCase() === "#C8FF00"), LIME = lime.f;
    const rnd = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };   // 매번 같은 지터
    const moon = dots.filter(d => d.x < CUT && d !== lime), dl = d => Math.hypot(d.x - lime.x, d.y - lime.y), minD = Math.min(...moon.map(dl)), maxD = Math.max(...moon.map(dl));
    const tx0 = Math.min(...dots.filter(d => d.x >= CUT).map(d => d.x)), tx1 = Math.max(...dots.map(d => d.x));
    const delay = (d, i) => d === lime ? 1.7
      : d.x < CUT ? 2.2 + (dl(d) - minD) / (maxD - minD) * 1.3 + rnd(i) * .18   // 작은 도트 바로 뒤를 이어 가장 가까운 달 도트부터
      : 3.7 + (d.x - tx0) / (tx1 - tx0) * 1.6 + rnd(i) * .14;
    // 라임 점 주변 작은 도트: 원본의 흐린 격자 점 자리(= 달 도트와 같은 격자)를 그대로 씀
    //   라임 점에서 격자 2.3칸 안쪽만 → 전체가 원형으로 보임. 가까울수록 크고 진하게, 라임 점에서 방사형으로 켜짐
    const P = 7.44;   // 달 도트 격자 간격
    const grid = [...svg.querySelectorAll("circle[fill-opacity]")].map(c => ({ x: +c.getAttribute("cx"), y: +c.getAttribute("cy") }))
      .map(g => ({ ...g, t: Math.hypot(g.x - lime.x, g.y - lime.y) / P })).filter(g => g.x < CUT && g.t > .5 && g.t < 2.3);
    const acc = grid.map(g => ({ x: g.x, y: g.y, r: lime.r * Math.max(.26, .5 - (g.t - 1) * .17), op: Math.max(.4, 1 - (g.t - 1) * .45), d: 1.8 + (g.t - 1) * .3 }));
    const accents = acc.map(a => `<circle cx="${a.x}" cy="${a.y}" r="${a.r.toFixed(2)}" fill="${LIME}" fill-opacity="${a.op.toFixed(2)}" style="--d:${a.d.toFixed(2)}s"/>`).join("");
    const circ = (d, i, rr, fill) => `<circle cx="${d.x}" cy="${d.y}" r="${rr.toFixed(2)}"${fill ? ` fill="${fill}"` : ""} style="--d:${delay(d, i).toFixed(2)}s"/>`;
    const html = `<svg class="bl-svg" viewBox="0 0 ${w} ${h}" aria-label="NOCTA LAB">
      <g class="bl-m">${dots.map((d, i) => circ(d, i, d.r, d.f)).join("")}</g>
      <g class="bl-f" fill="#fff">${dots.map((d, i) => circ(d, i, d.r * .8)).join("")}</g>
      <g class="bl-a">${accents}</g></svg>`;
    // 브랜드 타일 첫 장 (로고 너비 1100px). 발표 페이지는 열 때 복제되므로 SECTIONS의 원본 페이지에 넣어둠
    const bl = SECTIONS.flatMap(s => s.pages || []).map(p => p.querySelector("#brandLogo")).find(Boolean);
    if (bl) {
      const k = 1100 / w, v = { width: w * k, height: h * k, "--lx": lime.x * k, "--ly": lime.y * k, "--dx": w * k / 2 - lime.x * k, "--ld": lime.r * 2 * k };
      bl.setAttribute("style", Object.entries(v).map(([p, val]) => `${p}:${val.toFixed(2)}px`).join(";"));
      bl.querySelector("svg")?.remove(); bl.insertAdjacentHTML("afterbegin", html);
    }
    // 브랜드 둘째 장 비교의 AFTER = 첫 장과 똑같은 로고 (다 켜진 상태, 너비 1000px)
    const cl = SECTIONS.flatMap(s => s.pages || []).map(p => p.querySelector("#cmpLogo")).find(Boolean);
    if (cl) { cl.style.width = "100%"; cl.style.aspectRatio = w + " / " + h; cl.innerHTML = html; }
    return { w, h, html, dots, acc, LIME };
  })();
  (window.NOCTA_LOGO && ($("#logoImg").src = window.NOCTA_LOGO), $("#logoImg").complete) ? readLogo() : $("#logoImg").addEventListener("load", readLogo);

  // ======================= 히어로: 아침 알림 하나 → 하루치 알림이 쏟아짐 =======================
  const stack = $("#stack"), hero = $("#hero"), ALL = [MORNING, ...NOTI], AUTO_AT = ALL.length;
  let notiN = 0, loopT = 0, attract = true;
  function pushNoti() {
    const [app, icon, ttl, msg, extra] = ALL[notiN++ % ALL.length], now = notiN > 1 && notiN % 3 === 0 ? "1분 전" : "지금";
    const face = extra?.startsWith("@"), pic = face ? NOTI_ART.face(extra.slice(1), icon) : NOTI_ART.icon(icon);
    const el = document.createElement("div"); el.className = "noti";
    el.innerHTML = `<span class="ic">${pic}</span><div class="tx"><b><span>${ttl}</span><small>${app} · ${now}</small></b><p>${msg}</p></div>${extra && !face ? NOTI_ART.thumb(extra) : ""}`;
    if (stack.children.length < 5) stack.prepend(el);
    else { // 폰 밖으로 쏟아짐 — 뒤로 갈수록 커져서 마지막엔 화면을 덮는다
      el.classList.add("spill");
      const n = notiN - 5, g = Math.min(4.2, 1 + n * .1 + n * n * .022), side = n % 2 ? .1 : .62;
      el.style.left = (side + Math.random() * .28) * 1920 - 197 + "px"; el.style.top = (.08 + GLY.hash(n, 4) * .8) * 1080 - 40 + "px";
      el.style.scale = g; el.style.zIndex = 11 + notiN; el.style.rotate = (Math.random() * 14 - 7) + "deg"; hero.appendChild(el);
    }
    const min = Math.round(lerp(420, 1366, Math.min(1, (notiN - 1) / (AUTO_AT - 1))));   // 아침 7:00 → 밤 22:46, 하루가 알림으로 흘러감
    $("#lockTime").textContent = `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
  }
  // 알림이 다 쌓이면 키를 누르지 않아도 바로 클라이맥스로 (누르면 더 빨리 넘어감)
  function attractLoop() {
    if (!attract) return;
    if (notiN >= AUTO_AT) { climax(); return; }
    pushNoti(); loopT = setTimeout(attractLoop, notiN === 1 ? 1000 : Math.max(70, 230 - notiN * 12));
  }

  // ======================= 클라이맥스 =======================
  let phase = "hero", climaxing = false, skip = false;
  const W8 = ms => wait(skip ? 0 : ms);
  async function climax() {
    if (climaxing) { skip = true; return; } climaxing = true; attract = false; clearTimeout(loopT);
    while (notiN < AUTO_AT) pushNoti();
    // 1) 알림은 멈추지 않고 계속 쏟아지고, 그 위를 글리프가 칸칸이 글리치로 덮어 간다
    const COVER = 1350, LOGOIN = 1150, op = $("#opLogo"), img = $("#logoImg");
    hero.classList.add("sleeping"); if (!skip) veilOn("cover", COVER);      // sleeping: 알림 뒤 흐림을 꺼서 끊기지 않게
    const pour = setInterval(pushNoti, 95);
    const shake = hero.animate([[0, 0], [-34, 0], [16, 10], [0, 0], [42, -8], [-12, 0], [0, 0]].map(([x, y]) => ({ translate: `${x}px ${y}px` })), { duration: 430, delay: 260, iterations: Infinity, easing: "steps(1, end)" });
    await W8(COVER + 140);
    clearInterval(pour); shake.cancel(); hero.style.visibility = "hidden";   // 이제 화면은 글리프뿐
    // 2) 글리프가 바깥 덩어리부터 깨져 사라지고, 몇 개는 튀어서 초승달의 도트 자리에 박힌다
    if (!LOGO.pts) readLogo();
    const BL = await BLOGO;
    if (!op.firstChild) op.innerHTML = BL.html;
    for (const k of ["left", "top", "width", "height"]) op.style[k] = img.style[k];
    op.style.setProperty("--dx", LOGO.dx + "px");
    const k0 = parseFloat(op.style.width) / BL.w, lx = parseFloat(op.style.left) + LOGO.dx, ly = parseFloat(op.style.top);
    const parts = [...BL.dots, ...BL.acc].filter(d => d.x < 160).map((d, n) => { const c = VN[Math.floor(GLY.hash(n, 77) * VN.length)];
      return { sx: c.x, sy: c.y, x: lx + d.x * k0, y: ly + d.y * k0, s: d.r * 2 * k0, d: GLY.hash(n, 5) * .4, lime: !d.f || d.f === BL.LIME }; });
    if (!skip) veilOn("logo", LOGOIN, { parts });
    await W8(LOGOIN * 1.12);
    // 3) 글리프 달이 진짜 로고로 바뀌며 왼쪽으로 이동하고 글자가 N부터 써진다 (--sk: 달이 생기는 앞부분은 건너뜀)
    op.style.setProperty("--sk", "3.5s"); op.classList.remove("play"); op.offsetWidth; op.classList.add("play");
    await wait(90); fxStop();
    await W8(1500);
    $("#tagline").style.opacity = 1;
    await W8(900);
    // 6) 로고의 도트가 6개 타일의 글리프 도트 자리로 내려앉는다
    $("#tagline").style.opacity = 0;
    hero.classList.add("gone");
    const home = $("#home"); home.classList.add("birth", "show");   // 배치 계산을 위해 표시 (타일은 글리프 둘레로만 잘림)
    tiles.forEach(t => {
      t.style.setProperty("--clip0", "inset(30% 24% 30% 24% round 60px)");
      t.style.clipPath = "inset(50% 50% 50% 50% round 30px)";   // 처음엔 완전히 숨김
    });
    const targets = []; tiles.forEach((t, ti) => { const r = rectOf(t);
      boards[ti].cells.forEach(c => targets.push({ x: r.x + c.x, y: r.y + c.y, s: c.s, c: c.col === "lime" ? "#C8FF00" : "#EDF1FA", ti })); });
    // 화면의 SVG 로고 도트를 같은 자리·크기·색·밝기의 파티클로 바꿔치기 (라임 점 주변 작은 도트 포함) → 로고가 사라지는 틈 없이 그대로 출발
    const ks = parseFloat(op.style.width) / BL.w, ox0 = parseFloat(op.style.left), oy0 = parseFloat(op.style.top);
    const scr = (d, a) => ({ x: ox0 + d.x * ks, y: oy0 + d.y * ks, c: d.f || BL.LIME, s: d.r * 2 * ks, a });
    P = BL.dots.map(d => scr(d, 1)).concat(BL.acc.map(a => scr(a, a.op)));
    fxStart(); requestAnimationFrame(() => requestAnimationFrame(() => op.classList.remove("play")));   // 파티클이 한 번 그려진 다음 SVG를 치움
    // 가까운 타일부터: 목표를 x 순서로 섞지 않고, 파티클도 x 순으로 짝지어 흐름이 엉키지 않게
    P.sort((a, b) => a.x - b.x); targets.sort((a, b) => (a.x + a.y * .3) - (b.x + b.y * .3));
    moveTo(targets, { dur: 950, ease: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, order: (p, t) => t.ti * 90 + Math.random() * 150 });
    P.forEach(p => { p.ta = .85; });   // 타일 뒤 상징이 같은 밝기로 나타났다가 은은하게 가라앉음
    await W8(900);
    // 7) 글리프 둘레의 유리 캡슐이 생기고 → 타일 전체로 부풀어 오른다 (타일마다 시차)
    for (let ti = 0; ti < tiles.length; ti++) {
      const t = tiles[ti];
      setTimeout(() => {
        t.style.transition = "none"; t.style.clipPath = ""; t.offsetWidth; t.style.transition = "";   // --clip0 (캡슐) 상태
        P.forEach((p, i) => { if (targets[i % targets.length].ti === ti) { p.fd = performance.now(); p.fa0 = p.a; } });   // 같은 자리의 실제 도트로 부드럽게 교체
        requestAnimationFrame(() => setTimeout(() => t.classList.add("born"), 140));
      }, skip ? 0 : ti * 70);
    }
    await W8(260); home.classList.add("up");
    await W8(650);
    fxStop(); home.classList.remove("birth", "up"); tiles.forEach(t => t.classList.remove("born"));
    phase = "home"; climaxing = false; skip = false; go(0, true);
  }

  // ======================= 홈 + 시트 (NOCTA 앱과 같은 스프링) =======================
  const sheet = $("#sheet"), sc = $("#sc"), track = $("#track"), homeEl = $("#home"), dim = $("#dim");
  const INSET = 36, W = 1920 - INSET * 2, H = 1080 - INSET * 2;
  sc.style.width = W + "px"; sc.style.height = H + "px"; track.style.setProperty("--W", W + "px"); track.style.setProperty("--H", H + "px");
  const SH = { p: 0, v: 0, target: 0, raf: 0, g: null, el: null, open: -1 };

  // 팀 발표 타일: 장을 옆으로 밀지 않고 같은 자리에서 글리치로 바꿈 (js/brand-pix.js)
  const TEAM = new Set(["why", "whynot", "brand"]);
  function geom(el) { const r = rectOf(el); return { t: r.y - INSET, l: r.x - INSET, r: 1920 - INSET - (r.x + r.w), b: 1080 - INSET - (r.y + r.h), ox: r.x - INSET + r.w / 2, oy: r.y - INSET + r.h / 2 }; }
  function render(p) {
    const g = SH.g, q = clamp(p, 0, 1), i = 1 - Math.min(p, 1), T = g.t * i, L = g.l * i, Rr = g.r * i, B = g.b * i;
    const radius = lerp(92, 64, sstep(q, 0, .9));
    Object.assign(sheet.style, { top: INSET + T + "px", left: INSET + L + "px", right: INSET + Rr + "px", bottom: INSET + B + "px", borderRadius: radius + "px", opacity: sstep(p, 0, .15) });
    const scale = p === 1 && sheet.dataset.section === "whynot" ? "none" : `scale(${lerp(.8, 1, p)})`;
    Object.assign(sc.style, { left: -L + "px", top: -T + "px", transformOrigin: `${g.ox}px ${g.oy}px`, transform: scale, opacity: sstep(p, .3, .8) });
    if (SH.el) SH.el.style.opacity = 1 - sstep(p, 0, .15);
    homeEl.style.transform = q > .001 ? `scale(${1 - .05 * q})` : ""; dim.style.opacity = .6 * q;
  }
  function tickS(now) {
    const dt = Math.min(.032, (now - SH.last) / 1000 || .016); SH.last = now;
    const K = SH.target ? 230 : 300, C = SH.target ? 25 : 31;
    for (let n = 0; n < 2; n++) { SH.v += ((SH.target - SH.p) * K - SH.v * C) * dt / 2; SH.p += SH.v * dt / 2; }
    if (Math.abs(SH.target - SH.p) < .0015 && Math.abs(SH.v) < .02) { SH.p = SH.target; SH.v = 0; render(SH.p); SH.raf = 0; if (!SH.target) done(); return; }
    render(SH.p); SH.raf = requestAnimationFrame(tickS);
  }
  const run = () => { if (!SH.raf) { SH.last = performance.now(); SH.raf = requestAnimationFrame(tickS); } };
  const REDUCED_SONNO_LIGHT = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let sonnoPhoneTimer = 0;
  function updateSonnoPhoneLight(pane) {
    clearTimeout(sonnoPhoneTimer);
    const image = pane?.querySelector(".sonno-persona-image");
    if (!image) return;
    image.style.removeProperty("--phone-light");
    if (REDUCED_SONNO_LIGHT) return;

    let lit = true;
    let quickSteps = 0;
    let steadyCycles = 1 + Math.floor(Math.random() * 3);

    function flicker() {
      if (!pane.isConnected || !pane.classList.contains("is-on")) return;
      lit = !lit;
      const intensity = lit ? .94 + Math.random() * .06 : 0;
      image.style.setProperty("--phone-light", intensity.toFixed(2));

      if (quickSteps > 0) {
        quickSteps--;
      } else if (lit && --steadyCycles === 0) {
        quickSteps = 4;
        steadyCycles = 2 + Math.floor(Math.random() * 3);
      }

      const pause = quickSteps > 0
        ? 175 + Math.random() * 90
        : lit ? 420 + Math.random() * 880 : 320 + Math.random() * 570;
      sonnoPhoneTimer = setTimeout(flicker, pause);
    }
    sonnoPhoneTimer = setTimeout(flicker, 620 + Math.random() * 480);
  }
  let openT = 0;      // 팀 발표 타일의 글리프 오프닝이 끝나기를 기다리는 시계
  function done() { clearTimeout(sonnoPhoneTimer); clearTimeout(openT); delete sheet.dataset.section; sheet.removeAttribute("data-team"); sheet.classList.remove("show"); dim.classList.remove("on"); if (SH.el) { SH.el.style.opacity = ""; SH.el.classList.remove("src"); } SH.el = null; SH.open = -1; homeEl.style.transform = ""; track.innerHTML = ""; }
  function openSection(i, k) {
    const s = SECTIONS[i], el = tiles[i], team = TEAM.has(s.k), fresh = SH.open !== i;
    const over = team || s.k === "sonno";
    SH.k = k; clearTimeout(openT);
    if (fresh) {
      if (SH.el && SH.el !== el) { cancelAnimationFrame(SH.raf); SH.raf = 0; done(); SH.p = 0; SH.v = 0; }
      sheet.dataset.section = s.k; sheet.toggleAttribute("data-team", team);
      track.innerHTML = ""; s.pages.forEach((p, j) => { const c = p.cloneNode(true); c.style.left = (over ? 0 : j * W) + "px"; track.appendChild(c); });
      track.querySelectorAll("iframe[data-src]").forEach(f => f.src = f.dataset.src + (f.dataset.src.includes("?") ? "&" : "?") + "v=" + (window.V || Date.now()));   // 앱은 열 때만 불러옴
      $("#shTitle").textContent = s.name; sheet.style.setProperty("--tbg", s.bg);
      $("#shDots").innerHTML = s.pages.length > 1 ? "<i></i>".repeat(s.pages.length) : "";
      SH.g = geom(el); SH.el = el; el.classList.add("src"); SH.open = i; sheet.classList.add("show"); dim.classList.add("on");
      track.style.transition = "none"; track.style.translate = `${over ? 0 : -k * W}px 0`; track.offsetWidth; track.style.transition = "";
    }
    SH.target = 1; run();
    const panes = [...track.querySelectorAll(":scope > .pane")], prevK = panes.findIndex(p => p.classList.contains("is-on"));
    const show = () => {
      panes.forEach((p, j) => p.classList.toggle("is-on", j === k));
      if (s.k === "sonno") {
        track.querySelector(".is-blurring")?.classList.remove("is-blurring");
        if (prevK !== k && panes[k].matches(".sonno-render-blur, .sonno-slide-sequence")) {
          panes[prevK]?.classList.add("is-blurring");
        }
        const display = panes[k].querySelector("iframe[data-sonno-display]");
        if (display && !display.hasAttribute("src")) display.src = display.dataset.sonnoDisplay;
        updateSonnoPhoneLight(panes[k]);
      }
    };
    if (team) {
      track.style.translate = "0px 0";
      if (prevK >= 0 && prevK !== k) { const o = panes[prevK]; o.classList.add("is-leaving"); setTimeout(() => o.classList.remove("is-leaving"), 1400); }
      if (s.k === "brand" && k === 1) { panes[1].classList.toggle("from-hero", prevK === 0); panes[1].offsetWidth; }   // 첫 장에서 올 때만 로고가 이동
      const hold = fresh && k === 0 ? window.NOCTA_OPEN?.(s.k) || 0 : (window.NOCTA_OPEN?.(null), 0);                    // 타일을 열 때: 내용과 이어지는 글리프 오프닝
      if (hold) openT = setTimeout(show, hold); else show();
    }
    else { track.style.translate = `${over ? 0 : -k * W}px 0`; show(); }
    $("#shCount").textContent = `${String(k + 1).padStart(2, "0")} / ${String(s.pages.length).padStart(2, "0")}`;
    $("#shDots").querySelectorAll("i").forEach((d, j) => d.classList.toggle("on", j === k));
  }
  function closeSection() { if (SH.open < 0) return; clearTimeout(sonnoPhoneTimer); clearTimeout(openT); window.NOCTA_OPEN?.(null); track.querySelectorAll(".is-on").forEach(e => e.classList.remove("is-on")); dim.classList.remove("on"); SH.target = 0; run(); }

  const steps = [{ home: 0 }];
  SECTIONS.forEach((s, i) => { s.pages.forEach((_, k) => steps.push({ s: i, k })); steps.push({ home: i + 1 }); });
  let cur = -1;
  function go(n, force) {
    n = clamp(n, 0, steps.length - 1); if (n === cur && !force) return; cur = n;
    const st = steps[n], doneN = st.home != null ? st.home : st.s;
    tiles.forEach((t, j) => { t.classList.toggle("done", j < doneN); t.classList.toggle("next", st.home != null && j === st.home); });
    if (st.home != null) closeSection(); else openSection(st.s, st.k);
  }
  const goHome = () => go(steps.findIndex(s => s.home === SH.open + 1));
  tiles.forEach((t, j) => t.addEventListener("click", () => phase === "home" && !layer && go(steps.findIndex(s => s.s === j && s.k === 0))));

  // ---- 타일 호버: 기울기 · 빛 따라오기 · 색수차 — 스프링으로 부드럽게 ----
  const HV = tiles.map(t => ({ t, mx: 0, my: 0, h: 0, tx: 0, ty: 0, th: 0, px: 50, py: 30 }));
  HV.forEach(o => {
    o.t.addEventListener("pointermove", e => { const r = o.t.getBoundingClientRect(); const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      o.tx = u * 2 - 1; o.ty = v * 2 - 1; o.th = 1; o.px = u * 100; o.py = v * 100; });
    o.t.addEventListener("pointerleave", () => { o.tx = 0; o.ty = 0; o.th = 0; });
  });
  (function hoverLoop() {
    for (const o of HV) {
      o.mx += (o.tx - o.mx) * .08; o.my += (o.ty - o.my) * .08; o.h += (o.th - o.h) * .1;
      if (Math.abs(o.mx) + Math.abs(o.my) + o.h < .002 && !o.th) { if (o.t.style.transform) o.t.style.transform = ""; continue; }
      const s = o.t.style; s.setProperty("--mx", o.mx.toFixed(3)); s.setProperty("--my", o.my.toFixed(3)); s.setProperty("--hv", o.h.toFixed(3));
      s.setProperty("--px", o.px.toFixed(1) + "%"); s.setProperty("--py", o.py.toFixed(1) + "%");
      s.transform = `perspective(1400px) rotateX(${(-o.my * 5 * o.h).toFixed(2)}deg) rotateY(${(o.mx * 7 * o.h).toFixed(2)}deg) translateY(${(-8 * o.h).toFixed(2)}px) scale(${(1 + .015 * o.h).toFixed(4)})`;
    }
    requestAnimationFrame(hoverLoop);
  })();

  // ---- 계정 탭 → 메뉴(팀 소개 · 엔딩) ----
  let layer = null;      // 지금 떠 있는 것: "menu" | "team" | "end"
  const acct = $("#acct"), end = $("#end");
  function show(next) {
    if (next === layer) next = null;
    const was = layer; layer = next;
    acct.classList.toggle("open", layer === "menu"); $("#avatar").setAttribute("aria-expanded", layer === "menu");
    $("#members").classList.toggle("on", layer === "team"); $("#mdim").classList.toggle("on", layer === "team");
    end.classList.toggle("on", layer === "end");
    if (layer === "end") goodNight(); else if (was === "end") { end.classList.remove("lit"); GN.splice(0).forEach(clearTimeout); fxStop(); }
  }
  const GN = [];            // 엔딩 시계들
  function goodNight() {      // 글자가 뒤죽박죽 켜짐 → 잠시 머묾 → 바깥부터 글리프가 화면을 덮고, i 위의 라임 점 하나만 남아 숨 쉼
    GN.splice(0).forEach(clearTimeout); fxStop(); end.classList.remove("lit"); end.offsetWidth;
    const at = (ms, fn) => GN.push(setTimeout(() => layer === "end" && fn(), ms));
    at(350, () => { end.classList.add("lit"); window.NOCTA_SCRAMBLE?.($("#endText"), 0, 1000); });
    at(4200, () => { const b = rectOf($("#endDot")); veilOn("end", GLY.still ? 1 : 1900, { dot: { x: b.x + b.w / 2, y: b.y + b.h / 2, s: 47 } }); });
  }
  $("#avatar").addEventListener("click", () => show("menu"));
  $("#goTeam").addEventListener("click", () => show("team"));
  $("#goEnd").addEventListener("click", () => show("end"));
  for (const id of ["#mdim", "#teamX", "#end"]) $(id).addEventListener("click", () => show(null));
  $("#back").addEventListener("click", goHome);
  // 바깥을 누르면 닫힘: 펼친 창 밖(어두운 곳·화면 여백) → 홈 / 메뉴 밖 → 메뉴 닫기
  dim.addEventListener("click", goHome);
  document.addEventListener("click", e => {
    if (layer === "menu" && !acct.contains(e.target)) show(null);
    else if (phase === "home" && SH.open >= 0 && SH.target && (e.target === document.body || e.target === document.documentElement)) goHome();
  });

  // ---- 홈 배경: 일렁이는 글리프 ----
  const homeLive = () => layer !== "team" && layer !== "end" && !(SH.open >= 0 && SH.p > .98);
  GLY.field($("#homeField"), { W: 1920, H: 1080, run: homeLive, level: () => phase === "hero" && !hero.classList.contains("gone") ? 0 : 1, floor: .25,
    avoid: () => phase === "hero" ? { hole: [box($("#phone"))] } : { hole: tiles.map(box), soft: [box($(".top .logo")), box($("#avatar"))] } });
  function box(el) { const r = rectOf(el); return [r.x, r.y, r.x + r.w, r.y + r.h]; }
  // ---- 팀 소개 배경 + 맡은 제품의 글리프 ----
  const mBox = $("#members"), relBox = el => [el.offsetLeft, el.offsetTop, el.offsetLeft + el.offsetWidth, el.offsetTop + el.offsetHeight];
  GLY.field(mBox.querySelector(".m-field"), { run: () => layer === "team", avoid: () => ({ hole: [...mBox.querySelectorAll(".mcard")].map(relBox), soft: [relBox(mBox.querySelector(".mx"))] }) });
  const cards = [...mBox.querySelectorAll(".mcard canvas")].map(cv => { const g = G[cv.dataset.g], cols = Math.max(...g.map(r => r.length));
    return GLY.board(cv, g, { W: 536, H: 796, c0: Math.round((26 - cols) / 2), r0: 26 + Math.round((11 - g.length) / 2), seaX: cv.dataset.g.length * 300, sea: .7 }); });
  GLY.loop(now => { if (layer === "team") cards.forEach(b => b.draw(now)); });
  // ---- 엔딩 배경 ----
  GLY.field($("#endField"), { W: 1920, H: 1080, run: () => layer === "end", level: () => end.classList.contains("lit") ? .75 : .25, floor: .12, avoid: () => ({ soft: [box($("#endText")), box($(".en-logo"))] }) });

  Lab.keys(
    () => { if (phase === "hero") climax(); else if (layer === "end") return; else if (layer) show(null); else if (cur === steps.length - 1) show("end"); else go(cur + 1); },
    () => { if (layer) return show(null); if (phase === "home") { if (cur === 0) location.reload(); else go(cur - 1); } },
    { escape: () => { if (layer) return show(null); if (phase === "home" && SH.open >= 0) goHome(); }, m: () => phase === "home" && show("team") });
  stage.addEventListener("click", e => { if (phase === "hero") climax(); });
  // 시트 안 뷰어(iframe)에 포커스가 있어도 → ← Esc 로 발표를 넘길 수 있게 (cor/index.html?embed 가 키를 보내 줌)
  addEventListener("message", e => { if (e.data && e.data.nocta === "key") dispatchEvent(new KeyboardEvent("keydown", { key: e.data.key })); });
  if (location.hash === "#home") { hero.classList.add("gone"); homeEl.classList.add("show"); phase = "home"; go(0, true); }
  else setTimeout(attractLoop, 450);   // 폰 화면이 켜지자마자 아침 알림
  window.Main = { go, climax, steps, get phase() { return phase; } };
})();
