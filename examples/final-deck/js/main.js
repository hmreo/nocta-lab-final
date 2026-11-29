/* NOCTA LAB 최종발표 — 엔진 (히어로 연출 · 타일→시트 스프링 · 호버 · 멤버 패널)
   내용은 content.js, 발표 페이지는 index.html 의 <template id="pages"> 에서 고친다. */
(() => {
  const $ = s => document.querySelector(s), stage = $("#stage");
  Lab.fit(stage);
  const dots = new Lab.Dots(stage.querySelector(".dots"));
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
      else if (c === "O" || c === "o") s += `<circle class="on" style="--d:${(Math.random() * 4).toFixed(2)}s" cx="${cx}" cy="${cy}" r="${R[c]}" fill="#E9E8F6"/>`;
      else if (c === ":") s += `<circle cx="${cx}" cy="${cy}" r="${R[":"]}" fill="#E9E8F6" opacity=".55"/>`;
      else s += `<circle cx="${cx}" cy="${cy}" r="${R["."]}" fill="#E9E8F6" opacity=".14"/>`;
    }));
    return s + "</svg>";
  }
  SECTIONS.forEach(s => { const [a, b, c] = AURA[s.k]; s.bg = `radial-gradient(70% 80% at 15% 110%, ${a}aa, transparent 60%), radial-gradient(60% 70% at 95% 100%, ${b}99, transparent 60%), radial-gradient(50% 50% at 60% 0%, ${c}55, transparent 70%), #0c0e34`; });
  const tpl = $("#pages").content;
  SECTIONS.forEach((s, i) => {
    const [c1, c2, c3] = AURA[s.k];
    const html = `<article class="tile" style="--tbg:${s.bg};--i:${i};--c1:${c1};--c2:${c2};--c3:${c3}" data-k="${s.k}"><div class="aura"><i></i><i></i><i></i></div><div class="fringe"><i></i><i></i></div><div class="frost"></div>
      <span class="chk"></span><div class="gly">${glyph(G[s.k])}</div><div class="tx"><h3>${s.name}</h3><p>${s.desc}</p></div><span class="prog"><i></i></span></article>`;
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
      if (p.a <= .01) continue;
      ctx.globalAlpha = p.a; ctx.drawImage(spr(p.c), p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    ctx.globalAlpha = 1;
    if (single) { const k = 1 + single.pulse * .8, d = DOT * 1.6 * k;
      ctx.globalAlpha = .35 * single.pulse; ctx.drawImage(spr("#C8FF00"), 960 - d * 1.6, 540 - d * 1.6, d * 3.2, d * 3.2);
      ctx.globalAlpha = 1; ctx.drawImage(spr("#C8FF00"), 960 - d / 2, 540 - d / 2, d, d); single.pulse *= .92; }
    if (fxOn) requestAnimationFrame(fxLoop);
  }
  const fxStart = () => { if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); } };

  // ---------- 로고 PNG → 도트 중심 좌표 (덩어리 찾기) ----------
  const LOGO = { pts: null, box: null };
  function readLogo() {
    const img = $("#logoImg"); if (!img.naturalWidth) return;
    const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h).data, seen = new Uint8Array(w * h), blobs = [];
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || d[i * 4 + 3] < 128) continue;
      const st = [i]; seen[i] = 1; let sx = 0, sy = 0, n = 0, r = 0, g = 0, b = 0;
      while (st.length) { const q = st.pop(), qx = q % w, qy = (q / w) | 0; sx += qx; sy += qy; n++; r += d[q * 4]; g += d[q * 4 + 1]; b += d[q * 4 + 2];
        for (const nq of [q + 1, q - 1, q + w, q - w]) if (nq >= 0 && nq < w * h && !seen[nq] && d[nq * 4 + 3] >= 128 && Math.abs((nq % w) - qx) <= 1) { seen[nq] = 1; st.push(nq); } }
      if (n > 4) blobs.push({ x: sx / n, y: sy / n, n, c: `rgb(${(r / n) | 0},${(g / n) | 0},${(b / n) | 0})` });
    }
    const med = blobs.map(b => b.n).sort((a, b) => a - b)[blobs.length >> 1], diam = 2 * Math.sqrt(med / Math.PI);
    const k = DOT / diam, W = w * k, H = h * k, ox = 960 - W / 2, oy = 470 - H / 2;   // 로고 도트 지름 = DOT
    LOGO.pts = blobs.map(b => ({ x: ox + b.x * k, y: oy + b.y * k, c: b.c, s: 2 * Math.sqrt(b.n / Math.PI) * k }));
    Object.assign(img.style, { left: ox + "px", top: oy + "px", width: W + "px", height: H + "px" });
  }
  (window.NOCTA_LOGO && ($("#logoImg").src = window.NOCTA_LOGO), $("#logoImg").complete) ? readLogo() : $("#logoImg").addEventListener("load", readLogo);

  // ======================= 히어로: 알림 폭탄 =======================
  const stack = $("#stack"), hero = $("#hero");
  let notiN = 0, loopT = 0, attract = true, hrV = 84;
  function pushNoti() {
    const [app, col, ttl, msg] = NOTI[notiN++ % NOTI.length], mins = ["지금", "1분 전", "2분 전", "지금"][notiN % 4];
    const el = document.createElement("div"); el.className = "noti";
    el.innerHTML = `<span class="ic" style="background:${col}">${app[0]}</span><div class="tx"><b><span>${app} · ${ttl}</span><small>${mins}</small></b><p>${msg}</p></div>`;
    if (stack.children.length < 6) stack.prepend(el);
    else { // 폰 밖으로 쏟아짐
      el.classList.add("spill"); const side = Math.random() < .5;
      el.style.left = (side ? 90 + Math.random() * 440 : 1260 + Math.random() * 440) + "px"; el.style.top = (70 + Math.random() * 880) + "px";
      el.style.rotate = (Math.random() * 14 - 7) + "deg"; hero.appendChild(el);
    }
    hrV = Math.min(118, hrV + 1.6); $("#hr").textContent = Math.round(hrV);
    dots.set({ arousal: Math.min(1, .3 + notiN / 26), bpm: hrV });
    $("#heroMeter").style.opacity = notiN > 2 ? 1 : 0;
  }
  function resetHero() { stack.innerHTML = ""; hero.querySelectorAll(".spill").forEach(e => e.remove()); notiN = 0; hrV = 84; $("#hr").textContent = 84; }
  function attractLoop() {
    if (!attract) return;
    if (notiN > 34) { resetHero(); loopT = setTimeout(attractLoop, 1400); return; }
    pushNoti(); loopT = setTimeout(attractLoop, Math.max(170, 1100 - notiN * 42));
  }

  // ======================= 클라이맥스 =======================
  let phase = "hero", climaxing = false, skip = false;
  const W8 = ms => wait(skip ? 0 : ms);
  const beat = () => { single.pulse = 1; dots.wave(); const ring = document.createElement("div"); ring.className = "ring"; stage.appendChild(ring); setTimeout(() => ring.remove(), 2700); };
  async function climax() {
    if (climaxing) { skip = true; return; } climaxing = true; attract = false; clearTimeout(loopT);
    while (notiN < 22) pushNoti();
    await W8(300);
    // 1) 알림과 폰이 같은 크기의 점으로 부서진다
    P = [];
    [...hero.querySelectorAll(".noti"), $("#phone")].forEach(el => {
      const r = rectOf(el), isPhone = el.id === "phone";
      sampleRect(r, 20, isPhone ? "#8C96FF" : "#FFFFFF").forEach(q => {
        const ang = Math.atan2(q.y - 540, q.x - 960) + (Math.random() - .5), sp = 3 + Math.random() * 12;
        P.push({ x: q.x, y: q.y, c: Math.random() < .07 ? "#C8FF00" : q.c, s: DOT, a: .95, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp });
      });
    });
    hero.style.visibility = "hidden"; fxStart(); dots.set({ arousal: 1, bpm: 120, autoWave: false, center: [960, 540] });
    await W8(700);
    // 2) 한 점으로 빨려 들어가고, 세상이 꺼진다
    $("#black").style.opacity = 1;
    moveTo([{ x: 960, y: 540 }], { dur: 1100, spread: 400, ease: u => u * u * u });
    P.forEach(p => { p.ta = 0; });
    await W8(1500);
    P = []; single = { pulse: 0 };
    // 3) 심박 한 점 — 점·링·배경 파동이 모두 같은 중심(960,540), 점점 느려진다
    dots.set({ arousal: 0, bpm: 72, glow: .5 });
    const gaps = [200, 760, 890, 1050];
    for (let i = 0; i < gaps.length; i++) {
      await W8(gaps[i]); beat();
      if (i === 1) $("#black").style.opacity = .5;
      if (i === 3) $("#black").style.opacity = 0;
    }
    await W8(450);
    // 4) 점이 터지며 로고 PNG의 도트 자리로 — 다 모이면 실제 로고 이미지로 교체
    single = null;
    if (!LOGO.pts) readLogo();
    P = LOGO.pts.map(() => ({ x: 960, y: 540, c: "#C8FF00", s: DOT, a: 1 }));
    moveTo(LOGO.pts, { dur: 1400, order: (p, t) => Math.hypot(t.x - 960, t.y - 470) * .5 + Math.random() * 120 });
    dots.set({ bpm: 60 });
    await W8(1900);
    $("#logoImg").style.opacity = 1; P.forEach(p => p.a = 0);   // 같은 자리 같은 크기 → 이음새 없이
    await W8(200);
    $("#tagline").style.opacity = 1;
    await W8(1500);
    // 5) 로고의 도트가 6개 타일의 글리프 도트 자리로 내려앉는다
    $("#tagline").style.opacity = 0;
    hero.classList.add("gone");
    const home = $("#home"); home.classList.add("birth", "show");   // 배치 계산을 위해 표시 (타일은 글리프 둘레로만 잘림)
    tiles.forEach(t => {
      const tr = rectOf(t), gr = rectOf(t.querySelector(".gly svg")), pad = 18;
      t.style.setProperty("--clip0", `inset(${gr.y - tr.y - pad}px ${tr.x + tr.w - gr.x - gr.w - pad}px ${tr.y + tr.h - gr.y - gr.h - pad}px ${gr.x - tr.x - pad}px round 36px)`);
      t.style.clipPath = "inset(50% 50% 50% 50% round 30px)";   // 처음엔 완전히 숨김
    });
    const targets = []; tiles.forEach((t, ti) => t.querySelectorAll(".gly circle.on").forEach(c => { const r = rectOf(c); targets.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, s: r.w, c: c.getAttribute("fill"), ti }); }));
    const logoP = LOGO.pts.map(q => ({ x: q.x, y: q.y, c: q.c, s: q.s, a: 1 }));
    P = logoP; $("#logoImg").style.opacity = 0;
    // 가까운 타일부터: 목표를 x 순서로 섞지 않고, 파티클도 x 순으로 짝지어 흐름이 엉키지 않게
    P.sort((a, b) => a.x - b.x); targets.sort((a, b) => (a.x + a.y * .3) - (b.x + b.y * .3));
    moveTo(targets, { dur: 1200, ease: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, order: (p, t) => t.ti * 90 + Math.random() * 150 });
    await W8(1250);
    // 6) 글리프 둘레의 유리 캡슐이 생기고 → 타일 전체로 부풀어 오른다 (타일마다 시차)
    for (let ti = 0; ti < tiles.length; ti++) {
      const t = tiles[ti];
      setTimeout(() => {
        t.style.transition = "none"; t.style.clipPath = ""; t.offsetWidth; t.style.transition = "";   // --clip0 (캡슐) 상태
        P.forEach((p, i) => { if (targets[i % targets.length].ti === ti) p.a = 0; });                // 같은 자리의 실제 글리프로 교체
        requestAnimationFrame(() => setTimeout(() => t.classList.add("born"), 140));
      }, skip ? 0 : ti * 110 + 300 * (ti % 3 === 0 ? 0 : .3));
    }
    await W8(700); home.classList.add("up");
    await W8(900);
    fxOn = false; ctx.clearRect(0, 0, 1920, 1080); P = [];
    dots.set({ autoWave: true });
    phase = "home"; climaxing = false; skip = false; go(0, true);
  }

  // ======================= 홈 + 시트 (NOCTA 앱과 같은 스프링) =======================
  const sheet = $("#sheet"), sc = $("#sc"), track = $("#track"), homeEl = $("#home"), dim = $("#dim");
  const INSET = 36, W = 1920 - INSET * 2, H = 1080 - INSET * 2;
  sc.style.width = W + "px"; sc.style.height = H + "px"; track.style.setProperty("--W", W + "px"); track.style.setProperty("--H", H + "px");
  const SH = { p: 0, v: 0, target: 0, raf: 0, g: null, el: null, open: -1 };
  function geom(el) { const r = rectOf(el); return { t: r.y - INSET, l: r.x - INSET, r: 1920 - INSET - (r.x + r.w), b: 1080 - INSET - (r.y + r.h), ox: r.x - INSET + r.w / 2, oy: r.y - INSET + r.h / 2 }; }
  function render(p) {
    const g = SH.g, q = clamp(p, 0, 1), i = 1 - Math.min(p, 1), T = g.t * i, L = g.l * i, Rr = g.r * i, B = g.b * i;
    Object.assign(sheet.style, { top: INSET + T + "px", left: INSET + L + "px", right: INSET + Rr + "px", bottom: INSET + B + "px", borderRadius: lerp(52, 64, sstep(q, 0, .9)) + "px", opacity: sstep(p, 0, .15) });
    Object.assign(sc.style, { left: -L + "px", top: -T + "px", transformOrigin: `${g.ox}px ${g.oy}px`, transform: `scale(${lerp(.8, 1, p)})`, opacity: sstep(p, .3, .8) });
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
  function done() { sheet.classList.remove("show"); if (SH.el) { SH.el.style.opacity = ""; SH.el.classList.remove("src"); } SH.el = null; SH.open = -1; homeEl.style.transform = ""; track.innerHTML = ""; }
  function openSection(i, k) {
    const s = SECTIONS[i], el = tiles[i];
    if (SH.open !== i) {
      if (SH.el && SH.el !== el) { cancelAnimationFrame(SH.raf); SH.raf = 0; done(); SH.p = 0; SH.v = 0; }
      track.innerHTML = ""; s.pages.forEach((p, j) => { const c = p.cloneNode(true); c.style.left = j * W + "px"; track.appendChild(c); });
      track.querySelectorAll(".qr").forEach(q => q.innerHTML = window.__QR);
      track.querySelectorAll("iframe[data-src]").forEach(f => f.src = f.dataset.src);   // 앱은 열 때만 불러옴
      $("#shTitle").textContent = s.name; sheet.style.setProperty("--tbg", s.bg);
      $("#shDots").innerHTML = s.pages.length > 1 ? "<i></i>".repeat(s.pages.length) : "";
      SH.g = geom(el); SH.el = el; el.classList.add("src"); SH.open = i; sheet.classList.add("show");
      track.style.transition = "none"; track.style.translate = `${-k * W}px 0`; track.offsetWidth; track.style.transition = "";
    }
    SH.target = 1; run();
    track.style.translate = `${-k * W}px 0`;
    track.querySelectorAll(":scope > .pane").forEach((p, j) => p.classList.toggle("is-on", j === k));
    $("#shCount").textContent = `${String(k + 1).padStart(2, "0")} / ${String(s.pages.length).padStart(2, "0")}`;
    $("#shDots").querySelectorAll("i").forEach((d, j) => d.classList.toggle("on", j === k));
  }
  function closeSection() { if (SH.open < 0) return; track.querySelectorAll(".is-on").forEach(e => e.classList.remove("is-on")); SH.target = 0; run(); }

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
    dots.set({ bpm: BPMS[ph], arousal: st.s === 1 ? .7 : .1, glow: .45 });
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

  dots.set({ arousal: .3, bpm: 84, glow: .5 });
  $("#heroMeter").style.opacity = 0;
  if (location.hash === "#home") { hero.classList.add("gone"); homeEl.classList.add("show"); phase = "home"; go(0, true); }
  else setTimeout(attractLoop, 600);
  window.Main = { go, climax, steps, get phase() { return phase; } };
})();
