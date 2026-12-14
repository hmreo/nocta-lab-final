/* HYPNOS 타일 (배상준) 동작 — index.html 의 <section data-k="hypnos"> 전용. 덱 엔진(main.js)은 건드리지 않고,
   열린 장(.pane.is-on)이 바뀌는 것만 지켜보며 COR 와 같은 흐림 넘김 · 숫자 올라가기 · 표지 가습 연기를 켠다. */
(() => {
  const track = document.getElementById("track");
  if (!track) return;
  const BLUR_MS = 1100;          // 흐림 넘김 동안 앞 장을 붙잡아 두는 시간 (css 와 같게)
  const MIST_AT = 4000;          // 표지: 글자 펼침 → 빛 켜짐이 끝나고 연기가 나오기 시작하는 시각 (css --mist 와 같게)
  const MIST_RAMP = 5000;        // 연기가 처음 조금씩 → 일정하게 나올 때까지 (css --min 과 같게)
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = null, prevT = 0, timers = [], smokeRAF = 0;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  // ── 숫자 올라가기: data-count(끝 값) · data-dec(소수 자리) · data-pre/suf(앞뒤 글자) · data-at(시작 ms) · data-dur(길이 ms) ──
  function counts(p) {
    p.querySelectorAll("[data-count]").forEach(el => {
      const to = +el.dataset.count, dec = +(el.dataset.dec || 0), pre = el.dataset.pre || "", suf = el.dataset.suf || "";
      const txt = v => pre + v.toFixed(dec) + suf;
      if (REDUCED) { el.textContent = txt(to); return; }
      el.textContent = txt(0);
      later(+(el.dataset.at || 0), () => {
        const t0 = performance.now(), dur = +(el.dataset.dur || 1200);
        const tick = now => {
          const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          el.textContent = txt(to * e);
          if (k < 1 && p.classList.contains("is-on")) requestAnimationFrame(tick); else el.textContent = txt(to);
        };
        requestAnimationFrame(tick);
      });
    });
  }

  // ── 표지 가습 연기: 노즐에서 부드러운 연기 덩어리가 계속 피어올라 위·왼쪽으로 흩어짐 ──
  let SPR = null;
  function sprites() {   // 솜털 같은 연기 조각 3가지 (작은 흐린 원을 여러 겹 겹쳐 만듦)
    if (SPR) return SPR;
    SPR = [0, 1, 2].map(s => {
      const c = document.createElement("canvas"), n = 160; c.width = c.height = n;
      const x = c.getContext("2d");
      let seed = 7 + s * 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 46; i++) {
        const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), .7) * n * .24, r = n * (.1 + rnd() * .16);
        const cx = n / 2 + Math.cos(a) * d, cy = n / 2 + Math.sin(a) * d;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, "rgba(222,230,255,.07)"); g.addColorStop(.55, "rgba(205,216,255,.03)"); g.addColorStop(1, "rgba(200,210,255,0)");
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      }
      return c;
    });
    return SPR;
  }
  function smoke(p) {
    const cv = p.querySelector(".hy-smoke"); if (!cv) return;
    const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, NZ = { x: 532, y: 130 };   // 노즐 위치 (캔버스 안 좌표)
    const spr = sprites(), parts = [], start = performance.now() + MIST_AT;
    let last = performance.now(), acc = 0;
    const rand = (a, b) => a + Math.random() * (b - a);
    let slow = 1;   // 처음 나오는 연기는 느리게 올라감
    const spawn = now => parts.push({
      t0: now, life: rand(3.2, 5), x: NZ.x + rand(-14, 14), y: NZ.y - rand(4, 12), vx: rand(-22, 6) * slow, vy: rand(-58, -36) * slow,
      s0: rand(50, 80), s1: rand(200, 340), a: rand(.16, .3), r: rand(0, 6.28), vr: rand(-.3, .3), img: spr[(Math.random() * 3) | 0], ph: rand(0, 6.28) });
    const frame = now => {
      if (!p.isConnected || !p.classList.contains("is-on")) { ctx.clearRect(0, 0, W, H); smokeRAF = 0; return; }
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (now >= start) {
        const ramp = Math.min(1, (now - start) / MIST_RAMP), e = ramp * ramp * (3 - 2 * ramp);   // 처음엔 조금씩 · 느리게 → 5초 뒤 일정하게
        const puff = .45 + .55 * Math.pow(.5 + .5 * Math.sin((now - start) / 1000 * Math.PI * 2 / 1.7), 2);   // 푸슈슉: 1.7초마다 살짝 몰려나옴
        slow = .45 + .55 * e;
        acc += dt * (.6 + 8.4 * e) * puff;
        while (acc >= 1) { acc--; spawn(now); }
      }
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i], age = (now - q.t0) / 1000, k = age / q.life;
        if (k >= 1 || q.y < -200) { parts.splice(i, 1); continue; }
        q.vx += (-9 + Math.sin(now / 900 + q.ph) * 14) * dt;     // 왼쪽으로 흐르는 바람 + 일렁임
        q.vy *= 1 - .18 * dt;
        q.x += q.vx * dt; q.y += q.vy * dt;
        const s = q.s0 + (q.s1 - q.s0) * Math.pow(k, .55);
        const a = q.a * Math.min(1, k / .3) * Math.pow(1 - k, 1.4);   // 노즐에서 바로 진하지 않게 천천히 짙어졌다 옅어짐
        ctx.globalAlpha = a;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r + q.vr * age); ctx.drawImage(q.img, -s / 2, -s / 2, s, s); ctx.restore();
      }
      ctx.globalAlpha = 1;
      smokeRAF = requestAnimationFrame(frame);
    };
    cancelAnimationFrame(smokeRAF); smokeRAF = requestAnimationFrame(frame);
  }

  // ── 13쪽 2D 도면: 선을 따라 미리 잰 순서 지도(order.png, 0~254)대로 1초 만에 그려 나감 ──
  const DRAW_AT = 300, DRAW_MS = 1000;
  const loadImg = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  const drawData = new WeakMap();
  async function prepDraw(cv) {
    if (drawData.has(cv)) return drawData.get(cv);
    const job = (async () => {
      const [li, oi] = await Promise.all([loadImg(cv.dataset.lines), loadImg(cv.dataset.order)]);
      const w = cv.width, h = cv.height, t = document.createElement("canvas"); t.width = w; t.height = h;
      const g = t.getContext("2d", { willReadFrequently: true });
      g.drawImage(oi, 0, 0); const ord = g.getImageData(0, 0, w, h).data;
      g.clearRect(0, 0, w, h); g.drawImage(li, 0, 0); const src = g.getImageData(0, 0, w, h);
      const idx = [], tm = [], al = [];   // 보이는 점만 모아 둠
      for (let i = 0, n = w * h; i < n; i++) { const a = src.data[i * 4 + 3]; if (a) { idx.push(i); tm.push(ord[i * 4] / 254); al.push(a); } }
      return { src, idx: Uint32Array.from(idx), tm: Float32Array.from(tm), al: Uint8Array.from(al) };
    })();
    drawData.set(cv, job); return job;
  }
  function drawPlan(p) {
    const cv = p.querySelector(".p13-draw"); if (!cv) return;
    const ctx = cv.getContext("2d");
    prepDraw(cv).then(d => {
      if (!p.classList.contains("is-on")) return;
      const img = new ImageData(new Uint8ClampedArray(d.src.data), cv.width, cv.height), px = img.data, SOFT = .06;
      const paint = k => {   // k: 0~1 진행. 순서 값이 k 보다 앞선 점부터 부드럽게 나타남
        const edge = k * (1 + SOFT);
        for (let j = 0; j < d.idx.length; j++) { const v = Math.max(0, Math.min(1, (edge - d.tm[j]) / SOFT)); px[d.idx[j] * 4 + 3] = d.al[j] * v; }
        ctx.putImageData(img, 0, 0);
      };
      if (REDUCED) return paint(1);
      paint(0);
      later(DRAW_AT, () => {
        const t0 = performance.now();
        const tick = now => { const k = Math.min(1, (now - t0) / DRAW_MS); paint(1 - Math.pow(1 - k, 1.6));
          if (k < 1 && p.classList.contains("is-on")) requestAnimationFrame(tick); else paint(1); };
        requestAnimationFrame(tick);
      });
    });
  }

  // ── 장면 속 가습 연기: data-nz="x,y" (사진 px) 에서 가는 연기가 계속 피어오름 ──
  const PSPR = new Map();
  function plumeSprites(tint) {
    if (PSPR.has(tint)) return PSPR.get(tint);
    const s = [0, 1, 2].map(k => {
      const c = document.createElement("canvas"), n = 128; c.width = c.height = n; const x = c.getContext("2d");
      let seed = 11 + k * 37; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, d = Math.pow(rnd(), .7) * n * .22, r = n * (.1 + rnd() * .15), cx = n / 2 + Math.cos(a) * d, cy = n / 2 + Math.sin(a) * d;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${tint},.09)`); g.addColorStop(.55, `rgba(${tint},.035)`); g.addColorStop(1, `rgba(${tint},0)`);
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
      return c; });
    PSPR.set(tint, s); return s;
  }
  function plume(p) {
    p.querySelectorAll(".hy-plume").forEach(cv => {
      const ctx = cv.getContext("2d"), [nx, ny] = cv.dataset.nz.split(",").map(Number), A = +(cv.dataset.a || 1);
      const spr = plumeSprites(cv.dataset.tint || "236,238,246"), parts = [], rand = (a, b) => a + Math.random() * (b - a);
      let last = performance.now(), acc = 0;
      const spawn = t => ({ t0: t, life: rand(3.6, 4.6), x: nx + rand(-4, 4), y: ny - rand(0, 6), vx: rand(-7, 7), vy: rand(-145, -112), s0: rand(16, 26), s1: rand(110, 180), a: rand(.26, .4) * A, r: rand(0, 6.28), vr: rand(-.5, .5), img: spr[(Math.random() * 3) | 0], ph: rand(0, 6.28) });
      for (let age = 4.6; age > 0; age -= 1 / 26) {      // 이미 피어 있는 연기: 나이만큼 미리 움직여 둠
        const q = spawn(last - age * 1000);
        for (let s = 0; s < age; s += 1 / 30) { const tt = last - (age - s) * 1000; q.vx += Math.sin(tt / 700 + q.ph) * 26 / 30; q.vy *= 1 - .22 / 30; q.x += q.vx / 30; q.y += q.vy / 30; }
        parts.push(q);
      }
      const frame = now => {
        if (!p.isConnected || !p.classList.contains("is-on")) { ctx.clearRect(0, 0, cv.width, cv.height); return; }
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        acc += dt * 26; while (acc >= 1) { acc--;
          parts.push(spawn(now)); }
        ctx.clearRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = "lighter";
        for (let i = parts.length - 1; i >= 0; i--) {
          const q = parts[i], age = (now - q.t0) / 1000, k = age / q.life;
          if (k >= 1) { parts.splice(i, 1); continue; }
          q.vx += Math.sin(now / 700 + q.ph) * 26 * dt; q.vy *= 1 - .22 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
          const s = q.s0 + (q.s1 - q.s0) * Math.pow(k, .7);
          ctx.globalAlpha = q.a * Math.min(1, k / .12) * Math.pow(1 - k, 1.6);
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r + q.vr * age); ctx.drawImage(q.img, -s / 2, -s / 2, s, s); ctx.restore();
        }
        ctx.globalAlpha = 1; requestAnimationFrame(frame);
      };
      if (!REDUCED) requestAnimationFrame(frame);
    });
  }

  // ── WHY SLEEP 배경 글리프 (3~13 · 32 · 36쪽): WHY SLEEP 과 같은 글리프 · 빛 띠지만 더 옅고 느리게.
  //    카드 · 사진 · 글([data-av])과 맨 위 제목 · 로고 띠 뒤는 비워서 내용을 가리지 않음. 캔버스 하나를 켜진 장으로 옮겨 가며 씀 ──
  const SKY = (() => {
    const G = window.GLY; if (!G) return { attach() {} };
    const W = 1848, H = 1008, gap = 36, SIZE = gap * .75, SPEED = .38;
    const cv = document.createElement("canvas"), ctx = cv.getContext("2d"); cv.width = W; cv.height = H;
    const cols = Math.ceil(W / gap), rows = Math.ceil(H / gap), ox = (W - (cols - 1) * gap) / 2, oy = (H - (rows - 1) * gap) / 2;
    const want = new Float32Array(cols * rows), open = new Float32Array(cols * rows);
    const clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);
    const near = (q, x, y) => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - y, 0, y - q[3]));
    let pane = null, raf = 0, last = 0, nextScan = 0, show = 0;
    function scan() {
      const pb = pane.getBoundingClientRect(), z = pb.width / W; if (!z) return;
      const boxes = [...pane.querySelectorAll("[data-av], .hy-head")].map(e => { const r = e.getBoundingClientRect();
        return [(r.left - pb.left) / z, (r.top - pb.top) / z, (r.right - pb.left) / z, (r.bottom - pb.top) / z]; }).filter(q => q[2] > q[0]);
      for (let j = 0, n = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
        const x = ox + i * gap, y = oy + j * gap, d = Math.min(1e4, ...boxes.map(q => near(q, x, y)));
        want[n] = ease(clamp((d - 8) / 120));        // 내용 바로 뒤는 0, 120px 떨어지면 다 보임
      }
    }
    function frame(now) {
      if (!pane || !pane.isConnected || !pane.classList.contains("is-on")) { pane = null; raf = 0; return; }
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return; last = now;
      if (now > nextScan) { scan(); nextScan = now + 400; }
      show += (1 - show) * .05;
      const t = (G.still ? 8 : Math.floor(now / 125) / 8) * SPEED, beat = Math.floor(now / 700), ink = G.set("ink"), lime = G.set("lime");
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      for (let j = 0, n = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
        open[n] += (want[n] - open[n]) * .2; const o = open[n]; if (o < .02) continue;
        const x = ox + i * gap, y = oy + j * gap, L = G.liquid(x, y, t) * o;
        const g = L < .06 ? 0 : Math.min(5, Math.ceil(L * 5)), s = g ? SIZE * (.5 + .5 * L) : gap / 4;
        const a = show * o * (.024 * (.3 + .7 * o) + .09 * L);      // WHY SLEEP 의 절반 남짓 밝기
        if (a < .008) continue;
        const on = g > 2 && G.hash(n + 7, beat) > .993;               // 아주 가끔 라임 한 칸
        ctx.globalAlpha = on ? a + .06 : a;
        ctx.drawImage((on ? lime : ink)[Math.max(0, g - 1)], x - s / 2, y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }
    return { attach(p) {
      if (!p.classList.contains("hy-sky")) { pane = null; return; }
      const bg = p.querySelector(".hy-bg"); if (!bg) return;
      if (!pane) show = 0;
      bg.appendChild(cv); pane = p; scan(); open.set(want); nextScan = performance.now() + 400;
      if (!raf) raf = requestAnimationFrame(frame);
    } };
  })();

  // ── 사진 속 원래 연기가 계속 위로 흘러감: 떼어 낸 연기 그림을 두 겹으로 조금씩 올리며 번갈아 겹침(이음매 없음),
  //    위로 갈수록 살랑 흔들림 · 노즐 바로 위는 원본 그대로 붙어 있음 ──
  function flow(p) {
    p.querySelectorAll(".hy-flow").forEach(cv => {
      const ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
      loadImg(cv.dataset.src).then(img => {
        if (!p.classList.contains("is-on")) return;
        ctx.clearRect(0, 0, W, H);
        if (REDUCED) { ctx.drawImage(img, 0, 0); return; }
        const Z = Math.min(90, H * .4), D = Z * .9, T = 2.4;
        const fade = c => { const g = c.createLinearGradient(0, H - Z - 10, 0, H - 4); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)"); return g; };
        const base = document.createElement("canvas"); base.width = W; base.height = H; const b = base.getContext("2d");
        b.drawImage(img, 0, 0); b.globalCompositeOperation = "destination-in"; b.fillStyle = fade(b); b.fillRect(0, 0, W, H);
        const cut = fade(ctx), t0 = performance.now();
        const frame = now => {
          if (!p.isConnected || !p.classList.contains("is-on")) return;
          const t = (now - t0) / 1000;
          ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, W, H);
          for (const ph of [0, .5]) {
            const k = (t / T + ph) % 1, off = k * D; ctx.globalAlpha = 1 - Math.abs(2 * k - 1);
            for (let y = 0; y < H; y += 3) { const up = 1 - y / H, sx = Math.sin(y * .03 - t * 1.4 + ph * 4) * 7 * up * up;
              ctx.drawImage(img, 0, y, W, 3, sx, y - off, W, 3); }
          }
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = cut; ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = "source-over"; ctx.drawImage(base, 0, 0);
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    });
  }

  function enter(p) {
    document.getElementById("sheet")?.classList.toggle("hy-light", p.classList.contains("hy-light"));
    counts(p);
    SKY.attach(p);
    plume(p); flow(p);
    p.querySelectorAll("iframe[data-hy3d]").forEach(f => {      // 3D 분해 뷰: 처음엔 불러오고, 다시 들어오면 분해 동작을 처음부터
      if (!f.getAttribute("src")) f.src = f.dataset.hy3d; else f.contentWindow?.postMessage({ nocta: "hy3d", play: true }, "*");
    });
    if (p.classList.contains("hy-cover") && !REDUCED) smoke(p);
    if (p.classList.contains("hy-p13")) drawPlan(p);
  }
  function leave() { timers.forEach(clearTimeout); timers = []; }

  new MutationObserver(() => {
    const on = track.querySelector(":scope > .pane.hy.is-on");
    if (on === cur) return;
    const prev = cur;
    if (prev) leave(prev);
    cur = on;
    if (!on) return;
    track.querySelectorAll(":scope > .hy-prev").forEach(o => o.classList.remove("hy-prev"));
    clearTimeout(prevT);
    if (prev?.isConnected) { prev.classList.add("hy-prev"); prevT = setTimeout(() => prev.classList.remove("hy-prev"), BLUR_MS); }   // 새 장이 선명해지는 동안 앞 장을 남겨 둠
    else if (!REDUCED) {                                   // 타일을 막 열었을 때: 첫 장이 흐림에서 시작
      on.classList.add("hy-from");
      requestAnimationFrame(() => requestAnimationFrame(() => {
        on.classList.add("hy-from-run"); on.classList.remove("hy-from");
        setTimeout(() => on.classList.remove("hy-from-run"), 1900);
      }));
    }
    enter(on);
  }).observe(track, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
})();
