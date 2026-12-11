/* NOCTA LAB 최종발표 — 엔진 (히어로 연출 · 타일→시트 스프링 · 호버 · 멤버 패널)
   내용은 content.js, 발표 페이지는 index.html 의 <template id="pages"> 에서 고친다. */
(() => {
  const $ = s => document.querySelector(s), stage = $("#stage");
  Lab.fit(stage);
  // 배경: Figma "Liquid Metal" 셰이더(도트 마스크) + 같은 12px 격자 위 심박 파동. WebGPU가 없으면 도트만으로 그린다
  const useShader = !!(window.NoctaShader && NoctaShader.supported);
  const dots = new Lab.Dots(stage.querySelector(".dots"), { gap: 12, size: 3.2, off: 6, base: useShader ? 0 : .8, hot: .997 });
  dots.autoWave = false;   // 배경엔 퍼지는 파동 없이 셰이더의 유기적인 흐름만
  const hexC = h => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255, a: 1 });
  if (useShader) NoctaShader.mount(document.getElementById("liquid"), {   // 파라미터는 Figma 기제디 1209:19324 그대로, 색만 덱 팔레트(남색 → 라벤더)
    bands: 1.2, definition: 6, frequency: 1.37, speed: .55, exposure: 1.41, saturation: 1.89, contrastAmt: 2.52, amplitude: .62, grain: .12, featureScale: .7, seed: 542,
    color1: hexC("#070b33"), color2: hexC("#4b56c8"), color3: hexC("#9aa4ff"), color4: hexC("#c9cfff") });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (x, a, b) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const fitK = () => parseFloat(getComputedStyle(stage).getPropertyValue("--fit")) || 1;
  const rectOf = el => { const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(), k = fitK(); return { x: (a.left - b.left) / k, y: (a.top - b.top) / k, w: a.width / k, h: a.height / k }; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- 도트 글리프 (NOCTA 제품 로고 디자인 시스템) ----------
  // 내용(G · AURA · SECTIONS · BPMS · NOTI)은 content.js 에 있다
  const { G, AURA, SECTIONS, BPMS, NOTI } = window.NOCTA;
  // L 라임 큰 점 · O 큰 점 · o 중간 점 · : 작은 점 · 나머지 = 아주 흐린 격자 점
  const DOT = 10;   // 움직이는 도트(파티클)와 글리프 큰 점의 지름
  const R = { L: DOT / 2, O: DOT / 2, o: 3.7, ":": 2.4, ".": 1.7 };
  function glyph(rows, { gap = 13, scale = 1 } = {}) {
    const w = Math.max(...rows.map(x => x.length)) * gap, h = rows.length * gap;
    let s = `<svg width="${w * scale}" height="${h * scale}" viewBox="${-gap / 2} ${-gap / 2} ${w} ${h}">`;
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      const cx = x * gap, cy = y * gap;
      if (c === "L") s += `<circle class="on" cx="${cx}" cy="${cy}" r="${R.L}" fill="#C8FF00" style="filter:drop-shadow(0 0 6px #C8FF00)"/>`;
      else if (c === "O" || c === "o") s += `<circle class="on" style="--d:${(x * .22 + y * .08).toFixed(2)}s" cx="${cx}" cy="${cy}" r="${R[c]}" fill="#E9E8F6"/>`;   // 왼쪽에서 오른쪽으로 지나가는 반짝임 물결
      else if (c === ":") s += `<circle cx="${cx}" cy="${cy}" r="${R[":"]}" fill="#E9E8F6" opacity=".55"/>`;
      // "." (아주 흐린 격자 점)은 그리지 않음 — 타일 뒤 큰 로고가 깔끔하게
    }));
    return s + "</svg>";
  }
  // 타일 색을 조금 차분하게: AURA 색을 남회색(#2a2f63) 쪽으로 30% 섞는다 (시트 배경도 같은 색을 써서 열릴 때 이어짐)
  const mute = (h, t = .3) => { const n = parseInt(h.slice(1), 16), m = [42, 47, 99];
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (m[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  for (const k in AURA) AURA[k] = AURA[k].map(c => mute(c));
  // 멤버 버튼(원형): 타일 글리프와 같은 도트 문법으로 그린 사람. 몸은 원 아래까지 내려가서 원의 곡선을 따라 잘림(일자로 끊기지 않음)
  { const R = 36, IN = 29.5, G4 = 4.2;                                  // 버튼 반지름 · 도트가 들어가는 반지름 · 도트 간격
    const head = (x, y) => Math.hypot(x, y + 9.5) - 9.4;               // 머리 (음수 = 안쪽)
    const body = (x, y) => Math.hypot(x / 20.5, (y - 25.5) / 19) - 1;  // 어깨~몸 (아래로 열린 반원)
    let s = `<svg width="${R * 2}" height="${R * 2}" viewBox="${-R} ${-R} ${R * 2} ${R * 2}">`;
    for (let gy = -7; gy <= 7; gy++) for (let gx = -7; gx <= 7; gx++) {
      const x = gx * G4, y = gy * G4 + 1.4;
      if (Math.hypot(x, y) > IN) continue;                               // 원 밖 도트는 버림 → 몸 아래가 원을 따라 둥글게 끝남
      const d = Math.min(head(x, y), y > 5 ? body(x, y) * 19.5 : 9);
      if (d > .6) continue;
      const edge = Math.hypot(x, y) > IN - 3.5;                          // 원 가장자리 쪽은 작게
      s += `<circle class="on" style="--d:${((gx + 7) * .2 + (gy + 7) * .1).toFixed(2)}s" cx="${x}" cy="${y}" r="${d < -2.6 && !edge ? 1.75 : 1.25}" fill="#F2F3FF"/>`;
    }
    s += `<circle cx="${3 * G4}" cy="${-4 * G4 + 1.4}" r="1.9" fill="#C8FF00" style="filter:drop-shadow(0 0 3px #C8FF00)"/>`;   // 라임 포인트
    document.getElementById("avatar").innerHTML = s + "</svg>"; }
  SECTIONS.forEach(s => { const [a, b, c] = AURA[s.k]; s.bg = `radial-gradient(70% 80% at 15% 110%, ${a}aa, transparent 60%), radial-gradient(60% 70% at 95% 100%, ${b}99, transparent 60%), radial-gradient(50% 50% at 60% 0%, ${c}55, transparent 70%), #0c0e34`; });
  const tpl = $("#pages").content;
  SECTIONS.forEach((s, i) => {
    const [c1] = AURA[s.k];   // 타일은 색 하나 (레퍼런스 위젯처럼 한 색의 유기적인 빛)
    const html = `<article class="tile" style="--tbg:${s.bg};--i:${i};--c1:${c1}" data-k="${s.k}" data-v="${s.v || "ring"}"><div class="aura"><i></i><i></i><i></i><i></i></div><div class="core"></div><div class="frost"></div>
      <span class="chk"></span><div class="gly">${glyph(G[s.k], { scale: 2.5 })}</div><div class="eblur"></div><div class="tx"><h3>${s.name}</h3><p>${s.desc}</p></div><span class="prog"><i></i></span></article>`;
    (s.row === "team" ? $("#gTeam") : $("#gItem")).insertAdjacentHTML("beforeend", html);
    s.pages = [...tpl.querySelector(`[data-k="${s.k}"]`).children];
  });
  const tiles = [...document.querySelectorAll(".tile")];
  // 가짜 QR 모양 (배포 후 실제 QR로 교체)
  { let q = `<svg viewBox="0 0 25 25" shape-rendering="crispEdges">`; const fin = (x, y) => q += `<rect x="${x}" y="${y}" width="7" height="7" fill="#00062F"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#00062F"/>`;
    for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) if (Math.random() > .55 && !((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16))) q += `<rect x="${x}" y="${y}" width="1" height="1" fill="#00062F"/>`;
    fin(0, 0); fin(18, 0); fin(0, 18); window.__QR = q + "</svg>"; }

  // ======================= 파티클 (전부 같은 지름 DOT의 원) =======================
  const fx = $("#fx"), ctx = fx.getContext("2d"); const DPR = Math.min(2, devicePixelRatio || 1); fx.width = 1920 * DPR; fx.height = 1080 * DPR; ctx.scale(DPR, DPR);
  const SPR = {}; const spr = c => SPR[c] || (SPR[c] = Lab.Dots.sprite(c, DPR, 48));
  let P = [], fxOn = false, single = null;
  function sampleRect(r, step, col) { const out = []; for (let y = r.y + step / 2; y < r.y + r.h; y += step) for (let x = r.x + step / 2; x < r.x + r.w; x += step) out.push({ x, y, c: col }); return out; }
  function moveTo(targets, { dur = 1200, spread = 500, ease = u => 1 - Math.pow(1 - u, 4), order } = {}) {
    const now = performance.now();
    while (P.length < targets.length) { const s0 = P[(Math.random() * P.length) | 0] || { x: 960, y: 540, c: "#fff", s: DOT }; P.push({ ...s0, a: 0 }); }
    P.forEach((p, i) => {
      const t = targets[i % targets.length], extra = i >= targets.length;
      Object.assign(p, { fx: p.x, fy: p.y, tx: t.x, ty: t.y, t0: now + (order ? order(p, t) : Math.random() * spread), dur, ease, fa: p.a ?? 1, ta: extra ? 0 : 1, fs: p.s, ts: t.s || DOT, fc: p.c, tc: t.c || p.c, vx: null });
    });
  }
  function fxLoop(now) {
    ctx.clearRect(0, 0, 1920, 1080);
    for (const p of P) {
      if (p.t0 != null) { const u = clamp((now - p.t0) / p.dur, 0, 1), e = p.ease(u); p.x = lerp(p.fx, p.tx, e); p.y = lerp(p.fy, p.ty, e); p.a = lerp(p.fa, p.ta, u); p.s = lerp(p.fs, p.ts, u); if (u > .5) p.c = p.tc; }
      else if (p.vx != null) { p.x += p.vx; p.y += p.vy; p.vx *= .955; p.vy *= .955; }
      if (p.fd) p.a = p.fa0 * Math.max(0, 1 - (now - p.fd) / 650);   // 실제 글리프로 넘겨줄 때 서서히 사라짐
      if (p.a <= .01) continue;
      ctx.globalAlpha = p.a; ctx.drawImage(spr(p.c), p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    ctx.globalAlpha = 1;
    if (single) { const k = 1 + single.pulse * .8, d = (LOGO.limeS || DOT) * k;   // 박동이 잦아들면 로고 라임 점과 정확히 같은 크기·자리
      if (single.on == null) single.on = 1; single.on = Math.min(1, single.on + .03);   // 처음엔 천천히 켜짐 (약 0.6초)
      ctx.globalAlpha = .35 * single.pulse * single.on; ctx.drawImage(spr("#C8FF00"), 960 - d * 1.6, 540 - d * 1.6, d * 3.2, d * 3.2);
      ctx.globalAlpha = single.on; ctx.drawImage(spr("#C8FF00"), 960 - d / 2, 540 - d / 2, d, d); single.pulse *= .92; }
    if (fxOn) requestAnimationFrame(fxLoop);
  }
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
      G.brand = Array.from({ length: Rw + 1 }, (_, r) => Array.from({ length: C + 1 }, (_, c) => cells[r]?.[c] || " ").join(""));
      const bt = tiles.find(t => t.dataset.k === "brand"); if (bt) bt.querySelector(".gly").innerHTML = glyph(G.brand, { scale: 2.5 });
    }
  }
  // ---------- 로고 생성 모션 (오프닝 + 브랜드 타일 첫 장이 같은 모션을 씀) ----------
  // 고화질 SVG(assets/nocta_lab_logo.svg)의 원을 그대로 그림. 흐린 배경 격자 점(fill-opacity 있는 원)은 뺌
  // 점마다 등장 시각(--d): 라임 점 두근두근(브랜드: CSS .bl-dot / 오프닝: 심박 점) → 주변 작은 라임 도트가 방사형으로
  //   → 달이 라임 점에서 가까운 순서로 번짐 → 3.7s에 로고가 제자리로 이동하며 글자가 왼쪽(N)부터 써짐
  // 오프닝은 심박이 두근거림을 대신하므로 --sk(1.7s)만큼 앞당겨 재생 (css .op-logo)
  const OP_SP = .8;   // 오프닝 로고 생성 속도 배율 (css .op-logo --sp 와 같은 값, 작을수록 빠름)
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

  // ======================= 히어로: 알림 폭탄 =======================
  const stack = $("#stack"), hero = $("#hero");
  let notiN = 0, loopT = 0, attract = true, hrV = 84;
  function pushNoti() {
    const [app, col, ttl, msg] = NOTI[notiN++ % NOTI.length], mins = ["지금", "1분 전", "2분 전", "지금"][notiN % 4];
    const el = document.createElement("div"); el.className = "noti";
    el.innerHTML = `<span class="ic" style="background:${col}">${app[0]}</span><div class="tx"><b><span>${app} · ${ttl}</span><small>${mins}</small></b><p>${msg}</p></div>`;
    if (stack.children.length < 6) stack.prepend(el);
    else { // 폰 밖으로 쏟아짐 — 뒤로 갈수록 점점 커져서 마지막엔 화면 전체를 덮는다
      el.classList.add("spill");
      const n = notiN - 6, g = Math.min(4.6, 1 + n * n * .012 + n * .06);
      el.style.left = (Math.random() * 1920 - 197) + "px"; el.style.top = (Math.random() * 1080 - 40) + "px";
      el.style.scale = g; el.style.zIndex = 11 + notiN;
      el.style.rotate = (Math.random() * 14 - 7) + "deg"; hero.appendChild(el);
    }
    hrV = Math.min(118, hrV + 1.6);   // 심박은 숫자 대신 배경 파동으로만 느껴지게
    dots.set({ arousal: Math.min(1, .3 + notiN / 26), bpm: hrV });
  }
  // 알림이 다 쌓이면 키를 누르지 않아도 바로 클라이맥스로 (누르면 더 빨리 넘어감)
  const AUTO_AT = 34;
  function attractLoop() {
    if (!attract) return;
    if (notiN >= AUTO_AT) { climax(); return; }
    pushNoti(); loopT = setTimeout(attractLoop, Math.max(70, 520 - notiN * 22));
  }

  // ======================= 클라이맥스 =======================
  let phase = "hero", climaxing = false, skip = false;
  const SPEED = .65;   // 오프닝 전체 속도 (1 = 원래, 작을수록 빠름)
  const W8 = ms => wait(skip ? 0 : ms * SPEED);
  const beat = () => { single.pulse = 1; const ring = document.createElement("div"); ring.className = "ring"; stage.appendChild(ring); setTimeout(() => ring.remove(), 2700); };
  async function climax() {
    if (climaxing) { skip = true; return; } climaxing = true; attract = false; clearTimeout(loopT);
    while (notiN < AUTO_AT) pushNoti();
    await W8(150);
    // 1) 어둠이 화면 가장자리에서 가운데 한 점으로 조여든다 — 어둠이 닿는 알림부터 흐려지며 가운데 쪽으로 살짝 끌려간다
    dots.set({ arousal: .25, bpm: 90 });
    const night = $("#night"), NIGHT = 1900 * SPEED, FADE = 700 * SPEED + 250, R0 = 1400, R1 = -240;
    // 성능: 화면을 덮은 알림 30여 장이 각자 backdrop-filter(뒤 흐림)를 가진 채 겹쳐 움직이면 GPU가 매 프레임 화면 전체 블러를 장 수만큼 다시 계산해
    //       프레임이 50~90ms로 끊긴다(측정: JS 0ms, 렌더 5ms, 나머지는 GPU 합성). 어두워지는 동안은 흐림을 끄고 불투명도·이동만 움직인다.
    const rects = new Map([...hero.querySelectorAll(".spill"), $("#phone")].map(el => [el, rectOf(el)]));   // 레이아웃을 먼저 한 번에 읽음
    hero.classList.add("sleeping");
    night.style.transitionDuration = NIGHT + "ms"; night.classList.add("fall");
    const ez = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;   // CSS cubic-bezier(.6,0,.4,1) 근사
    const reach = d => { // 반지름이 d 에 닿는 시각(ms)
      let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; (R0 + (R1 - R0) * ez(m) + 60 > d) ? lo = m : hi = m; } return lo * NIGHT; };
    rects.forEach((r, el) => {
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      const d = Math.hypot(cx - 960, cy - 540) + Math.min(r.w, r.h) * .25, k = 40 / (Math.hypot(cx - 960, cy - 540) || 1);
      el.animate([                                           // 합성기만 쓰는 속성(불투명도·이동)만 → 큰 레이어를 다시 그리지 않음
        { translate: "0 0", opacity: 1 },
        { translate: `${(960 - cx) * k}px ${(540 - cy) * k}px`, opacity: 0 },
      ], { duration: FADE, delay: Math.max(0, reach(d) - FADE * .4), easing: "cubic-bezier(.4,0,.7,1)", fill: "forwards" });
    });
    // 2) 어둠이 다 모이는 지점(화면 가운데)에서 라임 점이 피어난다
    await wait(skip ? 0 : NIGHT * .86);
    single = { pulse: 1.2, on: 0 }; fxStart(); beat();
    await wait(skip ? 0 : NIGHT * .14 + 60);
    const blk = $("#black"); blk.style.transition = "none"; blk.style.opacity = 1; blk.offsetWidth; blk.style.transition = "";
    hero.style.visibility = "hidden"; night.classList.remove("fall"); night.style.transitionDuration = "0ms"; P = [];
    await W8(700);
    // 3) 심박 한 점 — 점·링이 같은 중심(960,540), 점점 느려진다
    dots.set({ arousal: 0, bpm: 72, glow: .5 });
    const gaps = [200, 760, 890, 1050];
    for (let i = 0; i < gaps.length; i++) {
      await W8(gaps[i]); beat();
      if (i === 1) $("#black").style.opacity = .5;
      if (i === 3) $("#black").style.opacity = 0;
    }
    await W8(450);
    // 4) 심박 라임 점이 그 자리 그대로 로고의 라임 점이 되고, 그 둘레로 초승달이 천천히 번지듯 피어난다 (글자는 아직 없음)
    if (!LOGO.pts) readLogo();
    //    (브랜드 타일 첫 장과 같은 도트 생성 모션: 라임 점 → 주변 작은 라임 도트가 방사형으로 → 달 → 로고가 왼쪽으로 이동하며 글자가 N부터)
    const BL = await BLOGO, op = $("#opLogo"), img = $("#logoImg");
    if (!op.firstChild) op.innerHTML = BL.html;
    for (const k of ["left", "top", "width", "height"]) op.style[k] = img.style[k];
    op.style.setProperty("--dx", LOGO.dx + "px");
    op.classList.remove("play"); op.offsetWidth; op.classList.add("play");
    dots.set({ bpm: 60 });
    await wait(skip ? 0 : 500); single = null;                  // 로고의 라임 점이 켜진 뒤 심박 점을 치움 (같은 자리·같은 크기라 이음새 없음)
    await wait(skip ? 0 : 3900 * OP_SP);           // (CSS 시간이라 SPEED 대신 OP_SP 배율) 달 → 이동·글자가 다 써질 때까지
    await W8(200);
    $("#tagline").style.opacity = 1;
    await W8(1400);
    // 6) 로고의 도트가 6개 타일의 글리프 도트 자리로 내려앉는다
    $("#tagline").style.opacity = 0;
    hero.classList.add("gone");
    const home = $("#home"); home.classList.add("birth", "show");   // 배치 계산을 위해 표시 (타일은 글리프 둘레로만 잘림)
    tiles.forEach(t => {
      t.style.setProperty("--clip0", "inset(36% 28% 36% 28% round 60px)");
      t.style.clipPath = "inset(50% 50% 50% 50% round 30px)";   // 처음엔 완전히 숨김
    });
    const targets = []; tiles.forEach((t, ti) => t.querySelectorAll(".gly circle.on").forEach(c => { const r = rectOf(c); targets.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, s: r.w, c: c.getAttribute("fill"), ti }); }));
    // 화면의 SVG 로고 도트를 같은 자리·크기·색·밝기의 파티클로 바꿔치기 (라임 점 주변 작은 도트 포함) → 로고가 사라지는 틈 없이 그대로 출발
    const ks = parseFloat(op.style.width) / BL.w, ox0 = parseFloat(op.style.left), oy0 = parseFloat(op.style.top);
    const scr = (d, a) => ({ x: ox0 + d.x * ks, y: oy0 + d.y * ks, c: d.f || BL.LIME, s: d.r * 2 * ks, a });
    P = BL.dots.map(d => scr(d, 1)).concat(BL.acc.map(a => scr(a, a.op)));
    fxStart(); requestAnimationFrame(() => requestAnimationFrame(() => op.classList.remove("play")));   // 파티클이 한 번 그려진 다음 SVG를 치움
    // 가까운 타일부터: 목표를 x 순서로 섞지 않고, 파티클도 x 순으로 짝지어 흐름이 엉키지 않게
    P.sort((a, b) => a.x - b.x); targets.sort((a, b) => (a.x + a.y * .3) - (b.x + b.y * .3));
    moveTo(targets, { dur: 1200, ease: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, order: (p, t) => t.ti * 90 + Math.random() * 150 });
    P.forEach(p => { p.ta = .85; });   // 타일 뒤 로고가 처음엔 같은 밝기(.85)로 나타났다가 은은하게(.2) 가라앉는다
    await W8(1250);
    // 7) 글리프 둘레의 유리 캡슐이 생기고 → 타일 전체로 부풀어 오른다 (타일마다 시차)
    for (let ti = 0; ti < tiles.length; ti++) {
      const t = tiles[ti];
      setTimeout(() => {
        t.style.transition = "none"; t.style.clipPath = ""; t.offsetWidth; t.style.transition = "";   // --clip0 (캡슐) 상태
        P.forEach((p, i) => { if (targets[i % targets.length].ti === ti) { p.fd = performance.now(); p.fa0 = p.a; } });   // 같은 자리의 실제 글리프로 부드럽게 교체
        requestAnimationFrame(() => setTimeout(() => t.classList.add("born"), 140));
      }, skip ? 0 : ti * 110 + 300 * (ti % 3 === 0 ? 0 : .3));
    }
    await W8(700); home.classList.add("up");
    await W8(1500);
    fxOn = false; ctx.clearRect(0, 0, 1920, 1080); P = [];
    phase = "home"; climaxing = false; skip = false; go(0, true);
  }

  // ======================= 홈 + 시트 (NOCTA 앱과 같은 스프링) =======================
  const sheet = $("#sheet"), sc = $("#sc"), track = $("#track"), homeEl = $("#home"), dim = $("#dim");
  const INSET = 36, W = 1920 - INSET * 2, H = 1080 - INSET * 2;
  sc.style.width = W + "px"; sc.style.height = H + "px"; track.style.setProperty("--W", W + "px"); track.style.setProperty("--H", H + "px");
  const SH = { p: 0, v: 0, target: 0, raf: 0, g: null, el: null, open: -1 };

  // ======================= CHAPTER 2 · WHY NOT 전용 연출 (chapter-2-why-not.html 에서 옮김) =======================
  // 입장: 타일이 커지며 화면이 꺼지고 → 가운데 라임 빛 → 점들이 바닥으로 쏟아졌다가 → 배경 도트 격자로 떠오름
  // 페이지 넘김: 가운데서 퍼지는 라임 파동이 다음 장을 드러냄 · 시트 배경엔 홈 도트 필드를 그대로 비춤
  const whyDots = sc.querySelector(".why-dots");
  const whyIntro = { shade: 145, zoom: 300, blackout: 420, light: 560, release: 1260, lift: 3130, grid: 4870, ready: 5230, end: 6380 };
  let whyTurn = null, whyEntry = null;
  const isWhy = () => sheet.dataset.section === "whynot";
  // 장을 옆으로 밀지 않고 같은 자리에서 바꾸는 섹션 (chapter 2: 파동 · 브랜드: 로고 확대)
  const OVERLAY = new Set(["whynot", "brand", "sonno"]), isOver = () => OVERLAY.has(sheet.dataset.section);

  function drawCenterLight(opacity, pulse) {
    const size = DOT * 1.6 * (1 + pulse * .8), light = spr("#C8FF00");
    ctx.globalAlpha = opacity * .35 * pulse; ctx.drawImage(light, 960 - size * 1.6, 540 - size * 1.6, size * 3.2, size * 3.2);
    ctx.globalAlpha = opacity; ctx.drawImage(light, 960 - size / 2, 540 - size / 2, size, size); ctx.globalAlpha = 1;
  }
  function clearWhyTurn() {
    if (!whyTurn) return;
    whyTurn.cancel(); whyTurn = null; delete sc.dataset.whyTurn;
    track.querySelector(".why-pane.is-leaving")?.classList.remove("is-leaving");
  }
  function turnWhyPage(outgoing, showPage) {
    showPage(); outgoing.classList.add("is-leaving"); sc.dataset.whyTurn = "reveal"; dots.wave();
    const reveal = sc.animate({ "--why-turn": ["0", "1"] }, { duration: 1160, easing: "cubic-bezier(.25,.18,.55,1)", fill: "forwards" });
    whyTurn = reveal; reveal.onfinish = () => { if (whyTurn === reveal) clearWhyTurn(); };
  }
  function whyEntryParticles() {
    const targets = [], gap = dots.gap;
    for (let y = gap * 3; y < 1080 - gap * 2; y += gap) for (let x = gap * 3; x < 1920 - gap * 2; x += gap) {
      if (Math.random() > .28) continue;
      const height = 1 - y / 1040;
      targets.push({ x, y, floorX: lerp(Math.max(72, x - 118), Math.min(1848, x + 118), Math.random()), floorY: 904 + Math.random() * 107,
        sway: (Math.random() - .5) * 180, bounce: 12 + Math.random() * 28, liftDelay: height * 540 + Math.random() * 215, liftTime: 700 + height * 355 + Math.random() * 130 });
    }
    for (let i = targets.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [targets[i], targets[j]] = [targets[j], targets[i]]; }
    return targets.map((t, i) => { const angle = Math.random() * 2 * Math.PI, reach = 170 + Math.random() * 220;
      return { ...t, launchX: Math.cos(angle) * reach, launchY: Math.sin(angle) * reach, size: 4 + Math.random() * 5, color: Math.random() < .10 ? "#C8FF00" : "#E9E8F6",
        start: whyIntro.release + 385 * i / targets.length + Math.random() * 35, fallTime: 930 + Math.random() * 275 }; });
  }
  function drawWhyEntryWave(elapsed, start, strength) {
    const age = elapsed - start; if (age <= 0 || age >= 880) return;
    ctx.beginPath(); ctx.arc(960, 540, age * .38, 0, 2 * Math.PI); ctx.lineWidth = 2; ctx.strokeStyle = "#C8FF00";
    ctx.globalAlpha = strength * sstep(age, 0, 100) * (1 - sstep(age, 100, 880)); ctx.stroke(); ctx.globalAlpha = 1;
  }
  function whyFallPosition(p, elapsed, point) {
    const progress = clamp((elapsed - p.start) / p.fallTime, 0, 1), scatter = Math.sin(Math.PI * progress);
    point.x = lerp(960, p.floorX, progress ** 1.35) + p.launchX * scatter; point.y = lerp(540, p.floorY, progress ** 2.3) + p.launchY * scatter;
    return progress;
  }
  function drawWhyEntryEffects(particles, elapsed, clip) {
    ctx.clearRect(0, 0, 1920, 1080);
    const fade = 1 - sstep(elapsed, whyIntro.grid, whyIntro.ready);
    ctx.save(); ctx.beginPath(); ctx.roundRect(...clip); ctx.clip();
    const firstWave = whyIntro.light + 360;
    drawWhyEntryWave(elapsed, firstWave, .28); drawWhyEntryWave(elapsed, whyIntro.release, .55);
    const point = { x: 0, y: 0 };
    for (const p of particles) {
      const falling = elapsed - p.start, arrival = sstep(falling, 0, 105); if (arrival <= .01) continue;
      const fall = whyFallPosition(p, elapsed, point), rebound = clamp((falling - p.fallTime) / 260, 0, 1);
      const lift = sstep(elapsed, whyIntro.lift + p.liftDelay, whyIntro.lift + p.liftDelay + p.liftTime), drift = Math.sin(Math.PI * lift);
      const floorSize = lerp(p.size, dots.size * .68, fall);
      const x = lerp(point.x, p.x, lift) + p.sway * .25 * drift, y = lerp(point.y, p.y, lift) - Math.sin(Math.PI * rebound) * (1 - rebound) * p.bounce;
      const size = lerp(floorSize, dots.size, lift), color = lift > .75 && p.color !== "#C8FF00" ? "#B4BEFF" : p.color;
      ctx.globalAlpha = fade * arrival * (.98 - .58 * fall + .34 * drift - .13 * lift);
      ctx.drawImage(spr(color), x - size / 2, y - size / 2, size, size);
    }
    const glow = sstep(elapsed, whyIntro.light, whyIntro.release) * (1 - sstep(elapsed, whyIntro.release + 420, whyIntro.release + 770));
    if (glow > .01) {
      const pulse = .25 * sstep(elapsed, firstWave, firstWave + 90) * (1 - sstep(elapsed, firstWave + 90, whyIntro.release)) + .55 * (1 - sstep(Math.abs(elapsed - whyIntro.release), 0, 240));
      drawCenterLight(glow, pulse);
    }
    ctx.restore();
  }
  function clearWhyEntry() {
    if (!whyEntry) return;
    cancelAnimationFrame(whyEntry.frame); whyEntry.card.remove(); whyEntry.blackout.remove(); whyEntry.tile.classList.remove("why-entry-source");
    if (!whyEntry.gridLinked && isWhy()) dots.mirrorTo(whyDots);
    whyEntry = null; delete sheet.dataset.whyEntry;
    sheet.style.removeProperty("--why-entry-floor"); sheet.style.removeProperty("--why-entry-grid");
    ctx.clearRect(0, 0, 1920, 1080);
  }
  function openWhyEntry(tile) {
    sheet.dataset.whyEntry = "assemble";
    const card = tile.cloneNode(true);
    card.classList.remove("src", "next"); card.classList.add("why-entry-card");
    card.style.removeProperty("transform"); card.style.removeProperty("opacity"); card.inert = true; card.setAttribute("aria-hidden", "true");
    const aura = tile.querySelectorAll(".aura i");
    card.querySelectorAll(".aura i").forEach((glow, i) => { if (aura[i]) glow.style.transform = getComputedStyle(aura[i]).transform; });
    const particles = whyEntryParticles(), blackout = document.createElement("div");
    blackout.className = "why-entry-blackout"; blackout.setAttribute("aria-hidden", "true");
    sheet.appendChild(card); sheet.appendChild(blackout);   // 암전도 시트(타일) 안에서만 tile.classList.add("why-entry-source");
    const entry = { card, tile, blackout, frame: 0, clip: null, gridLinked: false };
    whyEntry = entry;
    const start = performance.now();
    cancelAnimationFrame(SH.raf); SH.raf = 0; SH.p = 0; SH.v = 0; SH.target = 1; render(SH.p);
    function tick(now) {
      const elapsed = Math.max(0, now - start);
      if (SH.p < 1) { SH.p = sstep(elapsed, 0, whyIntro.zoom); render(SH.p); }
      blackout.style.opacity = 1 - sstep(elapsed, whyIntro.release + 150, whyIntro.release + 1020);
      blackout.style.setProperty("--why-entry-shade", sstep(elapsed, whyIntro.shade, whyIntro.zoom));
      blackout.style.setProperty("--why-entry-dark", sstep(elapsed, whyIntro.shade + 70, whyIntro.blackout));
      if (elapsed >= whyIntro.blackout && card.isConnected) card.remove();
      if (elapsed >= whyIntro.light && sheet.dataset.whyEntry === "assemble") {
        if (!entry.gridLinked && elapsed >= whyIntro.grid - 160) { dots.mirrorTo(whyDots); entry.gridLinked = true; }
        drawWhyEntryEffects(particles, elapsed, entry.clip);
        const sinceRelease = elapsed - whyIntro.release;
        sheet.style.setProperty("--why-entry-floor", sstep(sinceRelease, 410, 970) * (1 - sstep(sinceRelease, 1940, 3340)));
        sheet.style.setProperty("--why-entry-grid", sstep(elapsed, whyIntro.grid, whyIntro.ready));
        if (elapsed >= whyIntro.ready) sheet.dataset.whyEntry = "content";
      }
      if (elapsed < whyIntro.end) entry.frame = requestAnimationFrame(tick); else clearWhyEntry();
    }
    entry.frame = requestAnimationFrame(tick);
  }
  function geom(el) { const r = rectOf(el); return { t: r.y - INSET, l: r.x - INSET, r: 1920 - INSET - (r.x + r.w), b: 1080 - INSET - (r.y + r.h), ox: r.x - INSET + r.w / 2, oy: r.y - INSET + r.h / 2 }; }
  function render(p) {
    const g = SH.g, q = clamp(p, 0, 1), i = 1 - Math.min(p, 1), T = g.t * i, L = g.l * i, Rr = g.r * i, B = g.b * i;
    const radius = lerp(whyEntry ? 56 : 92, 64, sstep(q, 0, .9));
    if (whyEntry) whyEntry.clip = [INSET + L, INSET + T, W - L - Rr, H - T - B, radius];
    Object.assign(sheet.style, { top: INSET + T + "px", left: INSET + L + "px", right: INSET + Rr + "px", bottom: INSET + B + "px", borderRadius: radius + "px", opacity: whyEntry ? 1 : sstep(p, 0, .15) });
    const scale = p === 1 && isWhy() ? "none" : `scale(${lerp(.8, 1, p)})`;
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
  // ---------- 제품 오픈 페이지 (HYPNOS · SONNO PRO · COR) ----------
  // 타일을 열면 먼저 뜨는 표지: 남색 바탕 위 제품 도트 로고(위) · 도트 글씨 제품명(가운데) · NOCTA LAB 로고(맨 아래). 디자인 좌표는 1920×1080 기준
  // 2초 뒤 유리(글래스모피즘)가 위를 덮고, 그 아래 표지는 서서히 사라지며, 유리 위로 본 페이지가 나타난다
  const INTRO = { hypnos: "HYPNOS", sonno: "SONNO PRO", cor: "COR" }, INTRO_HOLD = 2000;
  const FONT = {   // 5×7 도트 글씨
    H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"], Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
    P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."], N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
    O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."], S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"], C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
    " ": ["...", "...", "...", "...", "...", "...", "..."],
  };
  let BLv = null; BLOGO.then(v => BLv = v);
  const IN = { el: null, glass: null, t: 0, dis: false, anims: [] };
  function introPaint(c, key) {
    const k = Math.min(W / 1920, H / 1080), ox = (W - 1920 * k) / 2, oy = (H - 1080 * k) / 2;
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = "#00042c"; c.fillRect(0, 0, W, H);
    c.translate(ox, oy); c.scale(k, k);
    // 제품 도트 로고 (타일 글리프와 같은 문법: L 라임 · O 큰 점 · o 중간 점 · : 작은 점). 보이는 점들의 가운데를 (960, 298)에 맞춤
    const rows = G[key], pg = 42, cells = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if ("LOo:".includes(ch)) cells.push({ ch, x, y }); }));
    const bx = (Math.min(...cells.map(q => q.x)) + Math.max(...cells.map(q => q.x))) / 2, by = (Math.min(...cells.map(q => q.y)) + Math.max(...cells.map(q => q.y))) / 2;
    cells.forEach(({ ch, x, y }) => {
      const px = 960 + (x - bx) * pg, py = 298 + (y - by) * pg, r = pg * { L: .5, O: .43, o: .31, ":": .2 }[ch];
      c.globalAlpha = ch === ":" ? .55 : 1; c.fillStyle = ch === "L" ? "#C8FF00" : "#ECECE6";
      c.shadowBlur = ch === "L" ? 24 : 0; c.shadowColor = "#C8FF00";
      c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
    });
    c.globalAlpha = 1; c.shadowBlur = 0;
    // 제품명 (가운데 도트 글씨)
    const txt = INTRO[key], adv = ch => (FONT[ch] || FONT[" "])[0].length + 1, tc = [...txt].reduce((s, ch) => s + adv(ch), 0) - 1;
    const pt = Math.min(31.6, 1500 / (tc - 1)), ty = 726 - 3 * pt; let cx = 960 - (tc - 1) / 2 * pt;
    c.fillStyle = "#E3E9F7"; c.beginPath();
    for (const ch of txt) { const f = FONT[ch] || FONT[" "];
      f.forEach((row, y) => [...row].forEach((v, x) => { if (v === "#") { const px = cx + x * pt, py = ty + y * pt; c.moveTo(px + pt * .47, py); c.arc(px, py, pt * .47, 0, Math.PI * 2); } }));
      cx += adv(ch) * pt; }
    c.fill();
    // 맨 아래 NOCTA LAB 로고 (초승달 + 글자, 원본 SVG 도트 그대로)
    if (BLv) { const td = BLv.dots, x0 = Math.min(...td.map(d => d.x - d.r)), x1 = Math.max(...td.map(d => d.x + d.r)),
        y0 = Math.min(...td.map(d => d.y - d.r)), y1 = Math.max(...td.map(d => d.y + d.r)), s = 350 / (x1 - x0);
      td.forEach(d => { c.fillStyle = d.f; c.beginPath(); c.arc(960 + (d.x - (x0 + x1) / 2) * s, 988 + (d.y - (y0 + y1) / 2) * s, d.r * s, 0, Math.PI * 2); c.fill(); }); }
  }
  function killIntro() {
    clearTimeout(IN.t); IN.anims.forEach(a => a.cancel()); IN.el?.remove(); IN.glass?.remove(); sc.classList.remove("intro-out");
    Object.assign(IN, { el: null, glass: null, t: 0, dis: false, anims: [] });
  }
  function showIntro(key) {
    killIntro();
    const cv = document.createElement("canvas"); cv.className = "intro"; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    introPaint(cv.getContext("2d"), key); sc.appendChild(cv); IN.el = cv;
    IN.t = setTimeout(dissolveIntro, INTRO_HOLD);
  }
  // 유리 덮기: 표지 위로 유리가 서서히 덮이고(흐림이 점점 짙어짐) → 그 아래 표지는 천천히 사라지고 → 유리 위로 본 페이지가 나타남
  function dissolveIntro() {
    if (!IN.el || IN.dis) return; IN.dis = true; clearTimeout(IN.t);
    const pane = track.querySelectorAll(":scope > .pane")[SH.k];
    if (REDUCED_INTRO) { pane?.classList.add("is-on"); IN.el.remove(); IN.el = null; return; }
    const gl = document.createElement("div"); gl.className = "intro-glass"; sc.appendChild(gl); IN.glass = gl;
    sc.classList.add("intro-out");                                   // 본 페이지(글자·헤더)를 유리보다 위로
    const ez = "cubic-bezier(.4,0,.2,1)";
    IN.anims.push(gl.animate([{ opacity: 0, backdropFilter: "blur(0px) saturate(100%)" }, { opacity: 1, backdropFilter: "blur(40px) saturate(150%)" }], { duration: 1000, easing: ez, fill: "forwards" }));
    const fade = IN.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1600, delay: 300, easing: ez, fill: "forwards" }); IN.anims.push(fade);
    setTimeout(() => { if (IN.glass === gl && track.children[SH.k] === pane) pane?.classList.add("is-on"); }, 700);   // 유리가 거의 덮였을 때 본 페이지 등장
    fade.onfinish = () => { if (IN.glass === gl) { IN.el?.remove(); IN.el = null; } };
  }
  const REDUCED_INTRO = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let sonnoPhoneTimer = 0;
  function updateSonnoPhoneLight(pane) {
    clearTimeout(sonnoPhoneTimer);
    const image = pane?.querySelector(".sonno-persona-image");
    if (!image) return;
    image.style.removeProperty("--phone-light");
    if (REDUCED_INTRO) return;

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
  function done() { killIntro(); clearTimeout(sonnoPhoneTimer); clearWhyEntry(); clearWhyTurn(); dots.mirrorTo(null); delete sheet.dataset.section; sheet.classList.remove("show"); if (SH.el) { SH.el.style.opacity = ""; SH.el.classList.remove("src"); } SH.el = null; SH.open = -1; homeEl.style.transform = ""; track.innerHTML = ""; }
  function openSection(i, k) {
    const s = SECTIONS[i], el = tiles[i];
    SH.k = k;
    if (SH.open === i && IN.el && !IN.dis) dissolveIntro();      // 오픈 페이지가 떠 있는 동안 넘기면 바로 흩어짐
    if (SH.open !== i) {
      if (SH.el && SH.el !== el) { cancelAnimationFrame(SH.raf); SH.raf = 0; done(); SH.p = 0; SH.v = 0; }
      const over = OVERLAY.has(s.k);   // chapter 2 는 장을 옆으로 넘기지 않고 같은 자리에서 파동으로 바뀜
      sheet.dataset.section = s.k;
      track.innerHTML = ""; s.pages.forEach((p, j) => { const c = p.cloneNode(true); c.style.left = (over ? 0 : j * W) + "px"; track.appendChild(c); });
      track.querySelectorAll(".qr").forEach(q => q.innerHTML = window.__QR);
      track.querySelectorAll("iframe[data-src]").forEach(f => f.src = f.dataset.src + (f.dataset.src.includes("?") ? "&" : "?") + "v=" + (window.V || Date.now()));   // 앱은 열 때만 불러옴
      $("#shTitle").textContent = s.name; sheet.style.setProperty("--tbg", s.bg);
      $("#shDots").innerHTML = s.pages.length > 1 ? "<i></i>".repeat(s.pages.length) : "";
      SH.g = geom(el); SH.el = el; el.classList.add("src"); SH.open = i; sheet.classList.add("show");
      track.style.transition = "none"; track.style.translate = `${isOver() ? 0 : -k * W}px 0`; track.offsetWidth; track.style.transition = "";
      if (isWhy() && SH.p < .01) openWhyEntry(el);
      if (INTRO[s.k] && k === 0) showIntro(s.k);                // 제품 타일: 오픈 페이지 먼저
    }
    if (!whyEntry) { SH.target = 1; run(); }
    const panes = [...track.querySelectorAll(":scope > .pane")], prevK = panes.findIndex(p => p.classList.contains("is-on"));
    const show = () => {
      panes.forEach((p, j) => p.classList.toggle("is-on", j === k && !(IN.el && !IN.dis)));
      if (s.k === "sonno") updateSonnoPhoneLight(panes[k]);
    };   // 오픈 페이지가 걷힐 때 등장
    if (isWhy()) {
      track.style.translate = "0px 0";
      if (prevK >= 0 && prevK !== k) {
        if (whyEntry) { clearWhyEntry(); SH.p = 1; SH.v = 0; render(1); }
        clearWhyTurn(); turnWhyPage(panes[prevK], show);
      } else show();
    } else if (isOver()) {
      track.style.translate = "0px 0";
      if (prevK >= 0 && prevK !== k) { const o = panes[prevK]; o.classList.add("is-leaving"); setTimeout(() => o.classList.remove("is-leaving"), 1400); }
      const brand = sheet.dataset.section === "brand";
      if (brand && k === 1) { panes[1].classList.toggle("from-hero", prevK === 0); panes[1].offsetWidth; }   // 첫 장에서 올 때만 로고가 이동
      show();
    }
    else { track.style.translate = `${-k * W}px 0`; show(); }
    $("#shCount").textContent = `${String(k + 1).padStart(2, "0")} / ${String(s.pages.length).padStart(2, "0")}`;
    $("#shDots").querySelectorAll("i").forEach((d, j) => d.classList.toggle("on", j === k));
  }
  function closeSection() { if (SH.open < 0) return; clearTimeout(sonnoPhoneTimer); clearTimeout(IN.t); clearWhyEntry(); clearWhyTurn(); track.querySelectorAll(".is-on").forEach(e => e.classList.remove("is-on")); SH.target = 0; run(); }

  const steps = [{ home: 0 }];
  SECTIONS.forEach((s, i) => { s.pages.forEach((_, k) => steps.push({ s: i, k })); steps.push({ home: i + 1 }); });
  let cur = -1;
  function go(n, force) {
    n = clamp(n, 0, steps.length - 1); if (n === cur && !force) return; cur = n;
    const st = steps[n], doneN = st.home != null ? st.home : st.s;
    tiles.forEach((t, j) => {
      const s = SECTIONS[j], seen = j < doneN ? s.pages.length : j === st.s ? st.k + 1 : 0;
      t.classList.toggle("done", j < doneN); t.classList.toggle("next", st.home != null && j === st.home);
      t.querySelector(".prog i").style.width = (seen / s.pages.length * 100) + "%";
    });
    const ph = Math.min(doneN, BPMS.length - 1);
    dots.set({ bpm: BPMS[ph], arousal: st.s === 1 ? .28 : .1, glow: .45 });   // chapter 2 는 디자인 파일 값(.28)
    if (st.home != null) closeSection(); else openSection(st.s, st.k);
  }
  tiles.forEach((t, j) => t.addEventListener("click", () => phase === "home" && !membersOn && go(steps.findIndex(s => s.s === j && s.k === 0))));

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

  // ---- 멤버 패널 ----
  let membersOn = false;
  function members(on) { membersOn = on ?? !membersOn; $("#members").classList.toggle("on", membersOn); $("#mdim").classList.toggle("on", membersOn); $("#avatar").classList.toggle("on", membersOn); }
  $("#avatar").addEventListener("click", e => { e.stopPropagation(); members(); });
  $("#mdim").addEventListener("click", () => members(false));
  $("#back").addEventListener("click", () => go(steps.findIndex(s => s.home === SH.open + 1)));

  Lab.keys(
    () => phase === "hero" ? climax() : membersOn ? members(false) : go(cur + 1),
    () => { if (phase === "home") { if (cur === 0) location.reload(); else go(cur - 1); } },
    { escape: () => { if (membersOn) return members(false); if (phase === "home" && SH.open >= 0) go(steps.findIndex(s => s.home === SH.open + 1)); }, m: () => phase === "home" && members() });
  stage.addEventListener("click", e => { if (phase === "hero") climax(); });
  // 시트 안 뷰어(iframe)에 포커스가 있어도 → ← Esc 로 발표를 넘길 수 있게 (cor/index.html?embed 가 키를 보내 줌)
  addEventListener("message", e => { if (e.data && e.data.nocta === "key") dispatchEvent(new KeyboardEvent("keydown", { key: e.data.key })); });

  dots.set({ arousal: .3, bpm: 84, glow: .5 });
  if (location.hash === "#home") { hero.classList.add("gone"); homeEl.classList.add("show"); phase = "home"; go(0, true); }
  else setTimeout(attractLoop, 400);
  window.Main = { go, climax, steps, get phase() { return phase; } };
})();
