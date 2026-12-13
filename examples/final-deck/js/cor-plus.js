/* COR 타일 추가 동작 (2026-12-14) — 열린 장(.pane.cor.is-on)이 바뀔 때마다 해당 장의 연출을 켬.
   · 저니맵: 글리프로 그린 배경 + 그래프 (곡선 근처 글리프가 밝고 크게, 보라 → 라임)
   · 스케치: 스위치 → 소등, 마우스를 따라 스포트라이트
   · 부풀림: 슬라이더로 모듈 크기
   · Synchronization: 글리프가 두 파형을 타고 흐르다 위상이 맞으면 라임 십자로
   · SYNK: 글자 움직임 · 타일에 마우스를 올리면 문구가 바뀜
   · 햅틱 기상: 은은한 글리프 배경 */
(() => {
  const track = document.getElementById("track"), sheet = document.getElementById("sheet");
  if (!track) return;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = null, raf = 0;

  // 글리프 5종(점·십자·엑스·아령·평평한 아령)을 색별로 한 번만 만들어 둠
  const tints = {};
  function glyphs(color) {
    if (tints[color]) return tints[color];
    const base = window.NOCTA_GLYPHS ? window.NOCTA_GLYPHS(64) : [];
    return tints[color] = base.map(g => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const x = c.getContext("2d"); x.drawImage(g, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, 64, 64);
      return c;
    });
  }
  const lerpHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const loop = fn => { cancelAnimationFrame(raf); let last = 0;
    const tick = t => { if (!cur?.classList.contains("is-on")) return; if (t - last > 1000 / 30) { last = t; fn(t); } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); };

  // ── 저니맵 ──
  const PAL = ["#7B5CFF", "#3D6BFF", "#C8FF00"];
  const palAt = u => u < .55 ? lerpHex(PAL[0], PAL[1], u / .55) : u < .72 ? lerpHex(PAL[1], PAL[2], (u - .55) / .17) : PAL[2];
  function journey(p) {
    const cv = p.querySelector(".jm2-gly"), path = p.querySelector(".jm2-line"); if (!cv || !path) return;
    const x = cv.getContext("2d"), W = cv.width, H = cv.height, C = 28;
    const ys = {}, L = path.getTotalLength();
    for (let l = 0; l <= L; l += 4) { const pt = path.getPointAtLength(l); ys[Math.round(pt.x / C)] = pt.y; }
    const X0 = 500, X1 = 1728;
    const pal = Array.from({ length: 21 }, (_, i) => glyphs(palAt(i / 20))), dim = glyphs("#93A3D6");
    const draw = t => {
      x.clearRect(0, 0, W, H);
      const head = REDUCED ? 1 : Math.min(1, (t - p._t0) / 2200);          // 곡선이 왼쪽부터 그려짐
      const pulse = ((t - p._t0) / 3200) % 1;                              // 곡선을 따라 흐르는 빛
      for (let gx = 0; gx * C < W; gx++) for (let gy = 0; gy * C < H; gy++) {
        const cx = gx * C + C / 2, cy = gy * C + C / 2, cy0 = ys[gx];
        const onCurve = cx >= X0 - 10 && cx <= X1 + 10 && cy0 !== undefined;
        const u = Math.max(0, Math.min(1, (cx - X0) / (X1 - X0)));
        const d = onCurve ? Math.abs(cy - cy0) : 1e9;
        const flick = hash(gx, gy + Math.floor(t / 140));
        if (onCurve && d < C * .75 && u <= head) {                         // 그래프: 곡선 위 글리프
          const glow = Math.max(0, 1 - Math.abs(u - pulse) * 8);
          const kind = u > .6 ? 1 : flick > .7 ? 2 : 0;
          const s = 18 + glow * 10;
          x.globalAlpha = .95; x.drawImage(pal[Math.round(u * 20)][kind], cx - s / 2, cy - s / 2, s, s);
        } else if (onCurve && d < C * 2.6 && u <= head) {                  // 곡선 둘레 번짐
          const s = 9; x.globalAlpha = .35 * (1 - d / (C * 2.6)) + (flick > .92 ? .3 : 0);
          x.drawImage(pal[Math.round(u * 20)][flick > .5 ? 0 : 3], cx - s / 2, cy - s / 2, s, s);
        } else {                                                           // 배경: 흐린 글리프 격자, 가끔 켜짐
          const k = Math.floor(hash(gx * 3, gy * 7) * 5), on = flick > .985;
          const s = on ? 10 : 5; x.globalAlpha = on ? .4 : .1;
          x.drawImage(dim[on ? k : 0], cx - s / 2, cy - s / 2, s, s);
        }
      }
      x.globalAlpha = 1;
    };
    p._t0 = performance.now(); loop(draw);
  }

  // ── 스케치: 스위치 + 스포트라이트 ──
  function sketch(p) {
    const btn = p.querySelector(".sk-btn"), dim = p.querySelector(".sk-dim"); if (!btn) return;
    p.classList.remove("is-dark");
    const urls = glyURL(), g = btn.querySelector(".sk-g"); let gi = 1;
    g.style.setProperty("--g", urls[gi]);
    btn.onclick = e => { e.stopPropagation(); p.classList.toggle("is-dark");
      gi = (gi + 1) % urls.length; g.style.setProperty("--g", urls[gi]);   // 누를 때마다 다음 글리프로 바뀌며 불이 꺼지고 켜짐
      btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop"); };
    p.onmousemove = e => { const r = p.getBoundingClientRect();
      dim.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%"); dim.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%"); };
  }

  // ── 부풀림 슬라이더 ──
  function inflate(p) {
    const r = p.querySelector(".inf-ctl input"), o = p.querySelector(".inf-ctl output"), m = p.querySelector(".inf-mod img"); if (!r) return;
    const set = () => { const v = +r.value; o.textContent = v + "%"; m.style.setProperty("--s", .7 + v / 100 * .55); m.style.setProperty("--glow", .1 + v / 100 * .5); };
    ["click", "pointerdown", "keydown"].forEach(ev => r.addEventListener(ev, e => e.stopPropagation()));
    r.oninput = set; set();
    if (!REDUCED) { r.value = 10; set(); setTimeout(() => { r.value = 45; set(); }, 900); }
  }

  // ── Synchronization: 글리프 파형 ──
  function syncWave(p) {
    const box = p.querySelector(".syn-wave"); if (!box) return;
    let cv = box.querySelector(".syn-gly");
    if (!cv) { cv = document.createElement("canvas"); cv.className = "syn-gly"; cv.width = 760; cv.height = 300; box.prepend(cv); }
    const x = cv.getContext("2d"), white = glyphs("#EDF1FA"), lime = glyphs("#C8FF00");
    const ease = t => t * t * (3 - 2 * t);
    loop(t => {
      x.clearRect(0, 0, 760, 300);
      const c = (t / 7000) % 1;                                            // 7초 주기: 엇갈림 → 맞춰짐 → 유지 → 다시 엇갈림
      const k = c < .45 ? ease(c / .45) : c < .8 ? 1 : 1 - ease((c - .8) / .2);
      const ph = t / 900;
      for (let i = 0; i < 38; i++) {
        const X = i * 20 + 10;
        const a = Math.sin(X / 250 * Math.PI * 2 - ph), y1 = 150 + 62 * a;
        const y2 = 150 + 62 * (-a + 2 * a * k);
        const s1 = 14, s2 = 14 + k * 6;
        x.globalAlpha = .75; x.drawImage(white[0], X - s1 / 2, y1 - s1 / 2, s1, s1);
        x.globalAlpha = 1; x.drawImage(lime[k > .95 ? 1 : (i % 3 === 0 ? 3 : 0)], X - s2 / 2, y2 - s2 / 2, s2, s2);
      }
      x.globalAlpha = 1;
    });
  }

  // ── SYNK: 문구 바꾸기 + 동기화되면 글자가 함께 뜀 ──
  let synkT = 0;
  function synk(p) {
    p.classList.remove("is-hover", "is-synced");
    p.querySelectorAll(".cor-flow li").forEach(li => { li.onmouseenter = () => { p.classList.add("is-hover"); window.COR_BLINK?.([li.querySelector("b")], 0, p); };
      li.onmouseleave = () => p.classList.remove("is-hover"); });
    clearTimeout(synkT); synkT = setTimeout(() => p.classList.add("is-synced"), 5200);   // 처음엔 따로 놀던 글자가 5초 뒤 한 박자로
  }

  // ── 은은한 글리프 배경 (햅틱 기상) ──
  function glyBg(p) {
    const cv = p.querySelector(".gly-bg"); if (!cv) return;
    cv.width = 1920; cv.height = 1080;
    const x = cv.getContext("2d"), g = glyphs("#FFDDB0"), lime = glyphs("#C8FF00"), C = 48;
    loop(t => {
      x.clearRect(0, 0, 1920, 1080);
      const r = ((t / 3200) % 1) * 1100;                                    // 가운데서 퍼지는 진동 링
      for (let gx = 0; gx * C < 1920; gx++) for (let gy = 0; gy * C < 1080; gy++) {
        const cx = gx * C + C / 2, cy = gy * C + C / 2, d = Math.hypot(cx - 960, cy - 540);
        const ring = Math.max(0, 1 - Math.abs(d - r) / 70);
        const tw = hash(gx, gy + Math.floor(t / 400));
        const s = 6 + ring * 10, kind = ring > .5 ? 1 : Math.floor(hash(gx, gy) * 5);
        x.globalAlpha = .07 + ring * .35 + (tw > .97 ? .15 : 0);
        x.drawImage(ring > .6 ? lime[kind] : g[kind], cx - s / 2, cy - s / 2, s, s);
      }
      x.globalAlpha = 1;
    });
  }

  // 글리프 마스크 URL (점 · 십자 · 엑스 · 아령 · 평평한 아령)
  let GU = null;
  const glyURL = () => GU ||= (window.NOCTA_GLYPHS ? window.NOCTA_GLYPHS(64).map(c => `url(${c.toDataURL()})`) : []);

  // 은은하게 떠다니는 글리프 (밝은 배경용)
  function softGly(p, cv, color, alpha) {
    cv.width = 1848; cv.height = 1008;
    const x = cv.getContext("2d"), g = glyphs(color), C = 46;
    loop(t => {
      x.clearRect(0, 0, 1848, 1008);
      for (let gx = 0; gx * C < 1848; gx++) for (let gy = 0; gy * C < 1008; gy++) {
        const cx = gx * C + C / 2, cy = gy * C + C / 2;
        const w = .5 + .5 * Math.sin(cx / 260 + cy / 340 + t / 2400), tw = hash(gx, gy + Math.floor(t / 500));
        const s = 5 + w * 9, k = w > .8 ? 1 : Math.floor(hash(gx, gy) * 5);
        x.globalAlpha = alpha * (.25 + w * .75) + (tw > .985 ? .12 : 0);
        x.drawImage(g[k], cx - s / 2, cy - s / 2, s, s);
      }
      x.globalAlpha = 1;
    });
  }

  // 파란 배경 장: 홈 화면과 같은 글리프 엔진(GLY.field)을 장마다 한 번 깔아 둠
  function blueField(p) {
    if (p._field || !window.GLY?.field) return;
    const cv = document.createElement("canvas"); cv.className = "bg-gly"; p.prepend(cv); p._field = true;
    GLY.field(cv, { floor: .22, run: () => p.isConnected && p.classList.contains("is-on"), level: () => .7 });
  }

  // 부풀림 1단계 ↔ 2단계: 넘김 없이 3D 만 앞 장의 자리에서 제자리로 이어서 움직임
  function linkMove(p) {
    p.classList.add("lk-from");
    requestAnimationFrame(() => requestAnimationFrame(() => p.classList.remove("lk-from")));
  }

  // 부풀림 1단계: 3D 뷰어의 조작 패널을 진행바 위로 올림 (왼쪽 네 타일과 아래 끝을 맞춤)
  function liftDock(p) {
    const v = p.querySelector("iframe.viewer3d");
    const put = () => { try { const d = v.contentDocument; if (d && !d.getElementById("lift")) { const st = d.createElement("style"); st.id = "lift"; st.textContent = ".dock{bottom:130px!important}"; d.head.append(st); } } catch (e) {} };
    put(); v.addEventListener("load", put, { once: true });
  }
  // 콜라보 28 ↔ 29: 배경·로고는 그대로, 제품 사진만 가우시안 블러로 바뀜
  let pbT = 0;
  function prodBlur(on, prev) {
    clearTimeout(pbT);
    on.classList.add("ch-xin"); prev.classList.add("ch-xout");
    pbT = setTimeout(() => { on.classList.remove("ch-xin"); prev.classList.remove("ch-xout"); }, 950);
  }

  // 콜라보 세 장: 로고는 시트에 붙여 두고(장이 넘어가도 그대로), 배경 밝기에 따라 색만 바뀜
  function chLock() {
    if (!sheet || sheet.querySelector(".ch-fixed")) return;
    const el = document.createElement("div"); el.className = "ch-fixed"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<i class="chf-ch"></i><span class="ch-x"></span><span class="chf-cor"></span>';
    sheet.append(el);
    fetch("assets/cor/cor-logo.svg").then(r => r.text()).then(t => { el.querySelector(".chf-cor").innerHTML = t.replace(/fill="#00062F"/g, 'fill="currentColor"'); });
  }

  // 시트 왼쪽 아래 COR 로고 (장이 넘어가도 고정)
  if (sheet && !sheet.querySelector(".cor-mark-fixed")) { const m = document.createElement("i"); m.className = "cor-mark-fixed"; m.setAttribute("aria-hidden", "true"); sheet.append(m); }

  chLock();
  let prevPane = null;
  new MutationObserver(() => {
    const on = track.querySelector(":scope > .pane.cor.is-on");
    if (on === cur) return;
    cur = on; cancelAnimationFrame(raf); clearTimeout(synkT);
    const prev = prevPane; prevPane = on;
    sheet?.classList.toggle("ch-on", !!on?.matches(".ch, .ch-white, .ch-pat"));
    sheet?.classList.toggle("ch-dark", !!on?.matches(".ch"));
    if (!on) return;
    const has = c => on.classList.contains(c);
    const u = glyURL(); if (u[2]) on.style.setProperty("--gly-x", u[1]);
    if (has("cor-sync") || has("cor-ux") || has("cor-gui")) blueField(on);
    if (has("cor-juk")) softGly(on, on.querySelector(".soft-gly"), "#3A4FB5", .22);
    if (has("lk-a")) liftDock(on);
    if ((has("ch-pat") && prev?.matches(".ch-white")) || (has("ch-white") && prev?.matches(".ch-pat"))) prodBlur(on, prev);
    if ((has("lk-a") && prev?.matches(".lk-b")) || (has("lk-b") && prev?.matches(".lk-a"))) linkMove(on);
    if (has("cor-journey")) journey(on);
    if (has("cor-sk")) sketch(on);
    if (has("cor-inflate")) inflate(on);
    if (has("cor-sync")) syncWave(on);
    if (has("cor-synk")) synk(on);
    if (has("cor-wake")) glyBg(on);
  }).observe(track, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
})();
