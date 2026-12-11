/* 팀 발표 타일의 디지털 모션 — 1)2)4)는 브랜드(NOCTA LAB) 타일, 3) 장 넘김과 오프닝은 WHY SLEEP · WHY NOT 도 함께 (참고: Sandisk 리브랜딩 모션 — 촘촘한 격자에서 픽셀이 점프하고 데이터가 기록되는 원리)
   1) 내용 등장: 로고 생길 때처럼 글리프로 켜지고 빡빡 깜빡임   2) 글자: 뒤죽박죽이다가 왼쪽부터 제 글자로
   3) 장 넘김: 격자 칸 단위로 튀는 글리치   4) 머무는 동안: 글리프·숫자가 가끔 깜빡임
   --- 1) 내용 등장
   크기와 종류가 다른 글리프들이 왼쪽부터 깜빡이며 켜져 내용이 됨 (css .blpix 와 같은 리듬).
   점이 켜지는 장면을 세로로 이어 붙인 그림(FRAMES 칸)을 만들어 마스크로 씌우고 한 칸씩 넘김 */
(() => {
  const sheet = document.getElementById("sheet"), track = document.getElementById("track");
  if (!sheet || !track || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const FRAMES = 15, CELL = 12, PX = 7, MS = 900;
  let G0 = null; const glyphs = () => G0 ||= window.NOCTA_GLYPHS();
  // [대상, 시작 시각(ms), 같은 대상이 여럿일 때 간격(ms)]
  const FAST = .65;   // 등장 순서를 당기는 비율 (작을수록 빠름)
  const PARTS = {
    "brand-cmp": [[".cmp-before img", 500, 0]],
    "brand-gcmp": [[".gc-before svg", 200, 110], [".gc-after svg", 850, 110]],
    "brand-gprin": [[".gp-svg", 150, 0], [".gp-field", 500, 0]],
    "brand-hier": [[".hr", 250, 190]],
    "brand-style": [[".cs-bar", 200, 0], [".ty-head", 750, 180], [".ty-display", 950, 180], [".ty-weights", 1150, 180]],
    "brand-hero": [],
    "brand-demo": [[".hx", 200, 0], [".ph", 450, 0], [".qr", 850, 0]],
  };
  const cache = new Map();
  function mask(w, h) {
    const cols = Math.max(1, Math.ceil(w / CELL)), rows = Math.max(1, Math.ceil(h / CELL)), key = cols + "x" + rows;
    if (!cache.has(key)) cache.set(key, new Promise(done => {
      const c = document.createElement("canvas"); c.width = cols * PX; c.height = rows * PX * FRAMES; const x = c.getContext("2d");
      const used = new Uint8Array(cols * rows), G = glyphs();
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        if (used[r * cols + q]) continue;
        let n = Math.random() < .5 ? 1 : Math.random() < .6 ? 2 : Math.random() < .75 ? 3 : 4;      // 글리프 크기: 1~4칸을 섞음
        fit: for (; n > 1; n--) { if (q + n > cols || r + n > rows) continue;
          for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (used[(r + y) * cols + q + z]) continue fit; break; }
        for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) used[(r + y) * cols + q + z] = 1;
        const d = (q + n / 2) / cols * .5 + Math.random() * .26, S = n * PX;   // 왼쪽부터, 들쭉날쭉
        for (let f = 1; f < FRAMES; f++) {
          const u = (f / (FRAMES - 1) - d) / .24; if (u < 0) continue;
          const X = q * PX, Y = (f * rows + r) * PX;
          if (u >= .95) { x.globalAlpha = 1; x.fillRect(X, Y, S, S); continue; }
          x.globalAlpha = u < .36 ? 1 : u < .54 ? .2 : u < .75 ? 1 : .5;
          const k = S * (u < .2 ? .55 : u < .75 ? 1.15 : .9), g = G[Math.floor(Math.random() * G.length)];   // 장면마다 다른 글리프
          x.save(); x.beginPath(); x.rect(X, Y, S, S); x.clip(); x.drawImage(g, X + (S - k) / 2, Y + (S - k) / 2, k, k); x.restore();
        }
      }
      c.toBlob(b => { const url = URL.createObjectURL(b), im = new Image(); im.src = url; im.decode().then(() => done(url), () => done(null)); });
    }));
    return cache.get(key);
  }
  const each = (pane, fn) => { for (const cls in PARTS) if (pane.classList.contains(cls))
    for (const [sel, at, gap] of PARTS[cls]) pane.querySelectorAll(sel).forEach((el, i) => { const w = el.offsetWidth || el.clientWidth, h = el.offsetHeight || el.clientHeight; if (w && h) fn(el, w, h, (at + i * gap) * FAST); }); };

  const TEXTY = ".b-sub, .ty-head, .ty-display, .ty-weights, .hx";
  const blink = el => el.animate({ opacity: [1, .08, 1, .3, 1, .6, 1] }, { duration: 300, easing: "steps(1, end)" });

  // --- 2) 글자 뒤죽박죽 → 제 글자
  const ABC = "ABCDEFGHKLMNPRSTUXYZabdeghknopqrsuvxz", NUM = "0123456789", HAN = "녹타잠달밤꿈점별빛숨결몸온도";
  const any = s => s[Math.floor(Math.random() * s.length)];
  const junk = ch => /\s/.test(ch) ? ch : /[0-9]/.test(ch) ? any(NUM) : /[가-힣]/.test(ch) ? any(HAN) : /[A-Za-z]/.test(ch) ? any(Math.random() < .25 ? NUM : ABC) : ch;
  const running = new Map();        // 글자 노드 → 되돌리기
  function scramble(el, delay = 0, dur = 900) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = [];
    while (walk.nextNode()) if (walk.currentNode.data.trim()) list.push(walk.currentNode);
    list.forEach(node => {
      running.get(node)?.();
      const final = node.data, chars = [...final], box = node.parentElement, t0 = performance.now() + delay;
      const solo = getComputedStyle(box).display !== "inline", keep = [box.style.width, box.style.whiteSpace];
      if (solo) { box.style.width = box.offsetWidth + "px"; box.style.whiteSpace = "nowrap"; }   // 글자 폭이 달라져도 자리가 흔들리지 않게
      const due = chars.map((_, i) => (.25 + .65 * i / Math.max(1, chars.length - 1) + Math.random() * .1) * dur);
      const stop = () => { clearInterval(iv); running.delete(node); node.data = final; if (solo) [box.style.width, box.style.whiteSpace] = keep; };
      const step = () => { const e = performance.now() - t0; if (e >= dur) return stop(); node.data = chars.map((c, i) => e >= due[i] ? c : junk(c)).join(""); };
      const iv = setInterval(step, 65); running.set(node, stop); step();
    });
  }
  const WORDS = {   // 장마다: [글자, 시작 시각(ms), 간격]
    "brand-hero": [[".bl-tag", 5500, 0]],
    "brand-style": [[".cs b", 500, 120], [".cs span", 600, 120], [".ty-head", 750, 180], [".ty-display", 950, 180], [".ty-weights", 1150, 180]],
    "brand-hier": [[".hr", 250, 190]],
    "brand-demo": [[".hx", 250, 0]],
  };
  function words(pane) { pane.querySelectorAll(".b-sub").forEach((el, i) => scramble(el, 60 + i * 450, 700));
    for (const cls in WORDS) if (pane.classList.contains(cls))
    for (const [sel, at, gap] of WORDS[cls]) pane.querySelectorAll(sel).forEach((el, i) => cls === "brand-hero" ? scramble(el, at, 1150) : scramble(el, (at + i * gap) * FAST, 900)); }

  // --- 3) 장 넘김: 격자 칸 단위로 끊어서
  //     글리치: 앞뒤로 튀며 나아가고, 화면이 가로로 찢어지고, 여러 글리프가 크기·색을 바꿔 가며 뒤섞임
  const W = 1848, H = 1008, ROWS = 14, COLS = 24, CW = W / COLS, RH = H / ROWS, TICK = 62;
  const LOUD = [.1, .28, .5, .4, .64, .82, .94, 1];   // 일곱 장면만 보여줌(빨리감기가 아니라 중간 장면을 건너뜀) · 나아가다 한 번 뒤로 튐
  const INK = ["#EDF1FA", "#EDF1FA", "#93A3D6", "#3A4FB5", "#C8FF00"];
  const fx = document.createElement("div"); fx.className = "bx-edge"; track.after(fx);
  fx.insertAdjacentHTML("afterend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="bx-tear" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.00001 0.011" numOctaves="1" seed="1" result="n"/>
    <feComponentTransfer in="n" result="b"><feFuncR type="discrete" tableValues=".1 .5 .5 .25 .5 .8 .5 .5 .95"/><feFuncG type="linear" slope="0" intercept=".5"/></feComponentTransfer>
    <feDisplacementMap in="SourceGraphic" in2="b" scale="150" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  const noise = fx.nextElementSibling.querySelector("feTurbulence"), amount = fx.nextElementSibling.querySelector("feDisplacementMap");
  const rnd = n => Math.floor(Math.random() * n);
  let turning = null, kinds = null;
  const CALM = [.1, .3, .52, .74, .92, 1];           // WHY SLEEP · WHY NOT: 브랜드보다 단순하게 — 작은 글리프 한 줄이 지나가며 다음 장으로
  function turn(from, to, dir) {
    const brand = sheet.dataset.section === "brand", PATH = brand ? LOUD : CALM;
    turning?.();
    kinds ||= glyphs().map(c => `url(${c.toDataURL()})`);
    const lag = Array.from({ length: ROWS }, () => rnd(brand ? 8 : 4)); let s = 0;
    const clip = (edge, right) => { let p = ""; edge.forEach((x, r) => p += `${x}px ${r * RH}px, ${x}px ${(r + 1) * RH}px, `);
      const far = right ? W * 2 : -W; return `polygon(${p}${far}px ${H}px, ${far}px 0px)`; };
    const done = () => { clearInterval(iv); turning = null; fx.textContent = ""; track.style.removeProperty("filter");
      for (const p of [from, to]) { p.classList.remove("is-wiping"); p.style.removeProperty("clip-path"); p.style.removeProperty("translate"); } };
    const cell = (c, r, n, o) => { const k = n * (brand ? 23 + Math.random() * 19 : 15 + Math.random() * 15), l = c * CW, t = r * RH;
      return `<i style="left:${l}px;top:${t}px;width:${n * CW}px;height:${n * CW}px;--gl:${"var(--g" + rnd(kinds.length) + ")"};--k:${k}px;background:${INK[rnd(INK.length)]};opacity:${o}"></i>`; };
    const step = () => {
      if (s >= PATH.length - 1) return done();
      const f = PATH[s++], heat = Math.sin(Math.PI * Math.min(1, s / PATH.length));   // 가운데쯤 가장 정신없음
      const adv = lag.map(l => Math.max(0, Math.min(COLS, Math.round(f * (COLS + (brand ? 8 : 4))) - l + (brand ? rnd(3) - 1 : 0))));
      const edge = adv.map(a => dir > 0 ? W - a * CW : a * CW);                        // 앞으로 = 오른쪽에서, 뒤로 = 왼쪽에서
      from.style.clipPath = clip(edge, dir < 0); to.style.clipPath = clip(edge, dir > 0);
      if (!brand) {
        let h = ""; edge.forEach((x, r) => { if (adv[r] > 0 && adv[r] < COLS) for (let k = 0; k < 2; k++) h += cell(Math.round(x / CW) + dir * k - (dir > 0 ? 0 : 1), r, 1, k ? .45 : .95); });
        fx.innerHTML = h; return;
      }
      const jx = () => Math.round((Math.random() - .5) * 3 * heat) * CW, jy = () => Math.random() < .3 ? Math.round((Math.random() - .5) * 2) * 24 : 0;
      from.style.translate = `${-dir * Math.floor(f * 6) * CW + jx()}px ${jy()}px`; to.style.translate = `${dir * Math.ceil((1 - f) * 4) * CW}px ${jy()}px`;
      noise.setAttribute("seed", rnd(900)); amount.setAttribute("scale", Math.round(heat * (120 + rnd(260)) * (Math.random() < .5 ? 1 : -1)));
      track.style.filter = Math.random() < .75 ? "url(#bx-tear)" : "none";
      let html = "";
      edge.forEach((x, r) => { if (adv[r] <= 0 || adv[r] >= COLS) return;             // 경계를 따라 뒤섞인 글리프
        for (let k = 0; k < 4; k++) if (Math.random() < .62) html += cell(Math.round(x / CW) + dir * k - (dir > 0 ? 0 : 1), r, 1 + .5 * (Math.random() < .2), (.95 - k * .2).toFixed(2)); });
      for (let q = 0, n = Math.round(heat * 40); q < n; q++) html += cell(rnd(COLS), rnd(ROWS), [1, 1, 1, 1, 1.4, 1.8][rnd(6)], (.25 + Math.random() * .6).toFixed(2));   // 화면 곳곳에 튀는 글리프
      fx.innerHTML = html;
    };
    kinds.forEach((u, i) => fx.style.setProperty("--g" + i, u));
    from.classList.add("is-wiping"); to.classList.add("is-wiping");
    if (sheet.dataset.section === "brand") from.querySelectorAll(".b-sub, .cs b, .cs span, .ty-head, .ty-display, .ty-weights, .hx").forEach(el => scramble(el, 200, 120));   // 나가는 글자도 뒤죽박죽
    const iv = setInterval(step, TICK); turning = done; step();
  }

  // --- 오프닝: 타일을 열면 글리프가 화면 가득 뒤죽박죽 튀다가 가운데로 빨려 들어가 라임 점이 되고, 그 점에서 로고가 피어남
  function opening(pane) {
    turning?.();
    kinds ||= glyphs().map(c => `url(${c.toDataURL()})`); kinds.forEach((u, i) => fx.style.setProperty("--g" + i, u));
    const SHOW = [[16, 1100], [44, 1100], [80, 1100], [110, 1100], [100, 1100], [80, 720], [54, 460], [32, 260], [14, 130]];   // 장면마다 [글리프 수, 가운데에서 떨어진 거리]
    let s = -5, iv = 0;                                         // 타일이 펼쳐지는 동안 잠깐 기다림
    const done = () => { clearInterval(iv); turning = null; fx.textContent = ""; };
    const step = () => {
      if (s >= SHOW.length) return done();
      if (s++ < 0) return;
      const [n, far] = SHOW[s - 1] || [0, 0], dot = pane.querySelector(".bl-dot"), b = fx.getBoundingClientRect(), r = dot.getBoundingClientRect(), z = b.width / W || 1;
      const cx = (r.left + r.width / 2 - b.left) / z, cy = (r.top + r.height / 2 - b.top) / z; let html = "";
      for (let q = 0; q < n; q++) {
        const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * far, size = (far > 1000 ? [.4, .4, .52, .65, .9][rnd(5)] : far > 400 ? .52 : .42) * CW;
        const x = Math.round((cx + Math.cos(a) * d) / 24) * 24 - size / 2, y = Math.round((cy + Math.sin(a) * d * .6) / 24) * 24 - size / 2;
        html += `<i style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;--gl:var(--g${rnd(kinds.length)});--k:${size * (.5 + Math.random() * .5)}px;background:${far < 500 && Math.random() < .5 ? "#C8FF00" : INK[rnd(INK.length)]};opacity:${(.35 + Math.random() * .65).toFixed(2)}"></i>`;
      }
      fx.innerHTML = html;
    };
    iv = setInterval(step, 85); turning = done;
  }

  // --- WHY SLEEP · WHY NOT 을 열 때: 내용을 글리프로 미리 보여주는 짧은 오프닝 (main.js 가 부름 → 끝나는 시각(ms)을 돌려줌)
  const GP = 42, cv = document.createElement("canvas"), FW = 44, FH = 24; cv.className = "bx-open"; cv.width = W; cv.height = H; fx.after(cv);
  const cx2 = cv.getContext("2d"); let opIv = 0;
  const put = (c, r, k, col, z = 1, a = 1) => { const p = GP * z * .74; cx2.globalAlpha = a; cx2.drawImage(GLY.set(col)[Math.max(0, Math.min(4, k))], c * GP - p / 2, r * GP - p / 2, p, p); };
  const SCENE = {
    // WHY SLEEP — 잠에 투자하는 사람들: 막대가 왼쪽부터 자라 오르며 글리프가 1 → 5번째로 커지고, 마지막 막대가 라임으로 솟음
    why(f) {
      const N = 13, out = f - 19;
      for (let b = 0; b < N; b++) { const top = 1 + Math.round(18 * Math.pow(b / (N - 1), 1.7)), up = Math.max(0, Math.min(1, (f - b * .75) / 5)), n = Math.ceil(top * up * (up < 1 ? .92 + Math.random() * .16 : 1)), last = b === N - 1;
        for (let r = 0; r < n; r++) for (let q = 0; q < 2; q++) { if (out > 0 && Math.random() < out / 5) continue;
          const tip = r >= n - 1; put(3.5 + b * 3 + q, FH - 2.5 - r, up < 1 && tip ? rnd(5) : Math.floor(r / 18 * 5), last || tip && up < 1 ? "lime" : r / 18 > .5 ? "white" : "ink", .95, out > 0 ? .8 : 1); } }
    },
    // WHY NOT — 그런데도 못 자는 이유: 라임 점(잠)을 둘러싼 고리가 점점 빨리 맴돌며 굵어지다가(집착) 깨져 흩어짐
    whynot(f) {
      const cx = FW / 2, cy = FH / 2, N = 34, turnN = f < 18 ? f * f * .075 + f * .5 : 33, out = f - 18;
      for (let n = 0; n < N; n++) { const past = turnN - ((n + N) % N); if (past <= 0 && f < 18) continue;
        const a = n / N * 6.283 - 1.57, lap = Math.min(4, Math.floor(turnN / 8)), R0 = 8.2 + (out > 0 ? out * out * 1.1 * (.5 + Math.random()) : (Math.random() - .5) * f * .03), head = Math.abs(((turnN * 1.6) % N) - n) < 2;
        for (let w = 0; w < (f > 9 ? 2 : 1); w++) put(Math.round((cx + Math.cos(a) * (R0 + w * 1.25)) * 2) / 2, Math.round((cy + Math.sin(a) * (R0 + w * 1.25)) * 2) / 2, out > 0 || Math.random() < .2 ? rnd(5) : lap, head && out <= 0 ? "lime" : w ? "mist" : "white", out > 0 ? .7 + Math.random() : .95, out > 0 ? Math.max(0, 1 - out / 6) : 1); }
      if (out <= 2) put(cx, cy, 0, "lime", Math.random() < .25 && f > 4 ? 1.2 : 3.4 - Math.min(2, f * .09), Math.random() < .22 && f > 8 ? .3 : 1);   // 잠들려다 자꾸 깨는 점
    },
  };
  window.NOCTA_OPEN = key => {
    clearInterval(opIv); cx2.clearRect(0, 0, W, H); if (!SCENE[key]) return 0;
    let f = -4; const LEN = 24, TK = 62;
    opIv = setInterval(() => { f++; cx2.globalAlpha = 1; cx2.clearRect(0, 0, W, H); if (f > LEN) return clearInterval(opIv); if (f >= 0) SCENE[key](f); }, TK);
    return (LEN + 2) * TK;
  };

  // --- 4) 머무는 동안 가끔 깜빡
  setInterval(() => {
    if (!on || document.hidden || turning) return;
    if (performance.now() - since < 3500) return;
    const gl = [...on.querySelectorAll(".brand-gcmp figure, .gc-row figure")];
    if (gl.length) blink(gl[Math.floor(Math.random() * gl.length)]);
    if (on.classList.contains("brand-style") && Math.random() < .45) { const t = [...on.querySelectorAll(".cs span, .ty-jbm .ty-display")]; scramble(t[Math.floor(Math.random() * t.length)], 0, 600); }
  }, 1100);

  let live = [], since = 0;
  function stop() { live.forEach(f => f()); live = []; [...running.values()].forEach(f => f()); }
  function reveal(pane) {
    stop();
    each(pane, (el, w, h, delay) => {
      let dead = false, anim = null;
      el.style.opacity = "0";
      const end = () => { dead = true; anim?.cancel(); for (const k of ["opacity", "mask", "-webkit-mask"]) el.style.removeProperty(k); };
      live.push(end);
      const t0 = performance.now();
      mask(w, h).then(url => {
        if (dead) return; if (!url) return end();
        for (const k of ["mask", "-webkit-mask"]) el.style.setProperty(k, `url(${url}) 0 0 / 100% ${FRAMES * 100}% no-repeat`);
        el.style.removeProperty("opacity");
        anim = el.animate({ maskPosition: ["0% 0%", "0% 100%"], webkitMaskPosition: ["0% 0%", "0% 100%"] },
          { duration: el.matches(TEXTY) ? 600 : MS, delay: Math.max(0, delay - (performance.now() - t0)), easing: `steps(${FRAMES - 1}, end)`, fill: "both" });
        anim.onfinish = () => { end(); if (!el.matches(".ph, .qr")) blink(el); };
      });
    });
  }
  var on = null;
  let before = null;
  const check = () => {
    const now = sheet.hasAttribute("data-team") ? track.querySelector(":scope > .pane.is-on") : null;
    if (now === before) return; const prev = before; before = now;
    const brand = now && sheet.dataset.section === "brand"; on = brand ? now : null; since = performance.now();
    if (!now) { turning?.(); stop(); return; }
    if (brand) { reveal(now); words(now); } else stop();
    if (now.classList.contains("brand-demo")) try { now.querySelector("iframe").contentWindow.reset(); } catch (e) {}   // 앱을 오프닝부터 다시 보여줌
    const all = [...track.children], a = all.indexOf(prev), b = all.indexOf(now);
    const logo = prev?.classList.contains("brand-hero") && now.classList.contains("brand-cmp");   // 첫 장 로고가 둘째 장으로 이어질 때는 부드럽게 (글리치 없음)
    if (logo) turning?.(); else if (!prev && now.classList.contains("brand-hero")) opening(now); else if (a >= 0) turn(prev, now, b > a ? 1 : -1);
  };
  window.NOCTA_SCRAMBLE = scramble;
  new MutationObserver(check).observe(track, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  // 타일을 열면 미리 만들어 둠 (장을 넘길 때 끊기지 않게)
  new MutationObserver(() => { if (sheet.dataset.section === "brand") setTimeout(() => track.querySelectorAll(":scope > .pane").forEach((p, i) => setTimeout(() => each(p, (el, w, h) => mask(w, h)), i * 150)), 900); })
    .observe(sheet, { attributes: true, attributeFilter: ["data-section"] });
})();
