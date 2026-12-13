/* COR 타일 (강현명) 동작 — index.html 의 <section data-k="cor"> 전용. 덱 엔진(main.js)은 건드리지 않고,
   열린 장(.pane.is-on)이 바뀌는 것만 지켜보며 넘김 효과 · 글리프 강조 · 영상 재생 · 내부 스크롤 연출 · 앱→3D 연동을 켠다. */
(() => {
  const track = document.getElementById("track"), sheet = document.getElementById("sheet");
  if (sheet && !sheet.querySelector(".cor-logo")) { const lg = document.createElement("i"); lg.className = "cor-logo"; lg.setAttribute("aria-hidden", "true"); sheet.append(lg); }   // 구석 NOCTA LAB 로고 (장과 함께 움직이지 않음)
  if (!track || !sheet) return;
  const DOWN_MS = 1100;   // 내려가기 넘김 시간 (css 와 같게)
  const BLUR_MS = 1100;   // 흐림 넘김 동안 앞 장을 붙잡아 두는 시간 (css 와 같게)
  const LAYER_MS = [900, 2300, 3700];   // 크기 장: 모듈 · 바디 · 패브릭이 나타나는 시각 (장에 들어온 뒤)
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = null, outT = 0, prevT = 0, layT = [], linkRAF = 0;
  const glT = new Map();

  // 사진·영상 파일이 아직 없으면 그 요소만 숨겨서 아래 빈칸 안내가 보이게
  addEventListener("error", e => {
    const t = e.target;
    if ((t.tagName === "IMG" || t.tagName === "VIDEO") && t.closest?.(".cor-ph")) t.hidden = true;
  }, true);

  const videos = p => [...p.querySelectorAll("video")].filter(v => !v.hidden);
  const play = v => { v.currentTime = 0; v.play().catch(() => {}); };

  // ── 글리프 강조: 덱의 다섯 글리프(js/glyphs.js)를 마스크로 써서 글자 네 모서리에서 깜빡이다 십자(1번)로 멈춤 ──
  let GL = null;
  const HUES = ["#3D6BFF", "#7B5CFF", "#FF4FB3", "#3EE6E0", "#FFDD61", "#EDF1FA"];   // 브랜드 색 (깜빡이는 동안)
  const LIME = "#C8FF00";                                                        // 멈출 때 형광
  const glyphURLs = () => GL ||= (window.NOCTA_GLYPHS ? window.NOCTA_GLYPHS(64).map(c => `url(${c.toDataURL()})`) : []);
  function blink(els, delay, p) {
    const urls = glyphURLs(); if (!urls.length) return;
    els.forEach(el => {
      clearTimeout(glT.get(el));
      if (!el.querySelector(":scope > .gl")) ["tl", "tr", "bl", "br"].forEach(c => { const i = document.createElement("i"); i.className = "gl " + c; el.append(i); });
      const marks = [...el.querySelectorAll(":scope > .gl")];
      marks.forEach(m => { m.style.opacity = 0; m.classList.remove("lit"); });
      let n = 0;
      const step = () => {
        if (!p.classList.contains("is-on")) return;
        const last = n >= 8 || REDUCED;
        marks.forEach(m => {
          m.style.setProperty("--g", urls[last ? 1 : Math.floor(Math.random() * urls.length)]);
          m.style.setProperty("--gc", last ? LIME : HUES[Math.floor(Math.random() * HUES.length)]);
          m.style.opacity = last ? 1 : Math.random() < .55 ? 1 : 0;   // 깜빡임
          m.classList.toggle("lit", last);
        });
        if (!last) { n++; glT.set(el, setTimeout(step, 38 + Math.random() * 34)); }
      };
      glT.set(el, setTimeout(step, delay));
    });
  }
  // 장에 들어올 때: 글자가 올라오는 순서(--i)를 따라 차례로 깜빡임. 내부 장면 · 크기 단계 글자는 따로
  window.COR_BLINK = blink;   // js/cor-plus.js 가 마우스를 올린 글자에 씀
  function glyphs(p, delay) {
    p.querySelectorAll("[data-gl]").forEach(el => {
      if (el.closest(".cor-scene, .cor-stages")) return;
      const i = +(getComputedStyle(el.closest("[data-in]") || el).getPropertyValue("--i") || 0);
      blink([el], delay + i * 110, p);
    });
  }

  // ── Inside COR: 프레임 358장을 휠로 천천히 감아 보여줌 (COR_scroll 연출) ──
  const IN = { imgs: null, f: 0, goal: 0, raf: 0, scene: -1, auto: null };
  function insideLoad(p) {
    // 덱이 타일을 열 때마다 장을 새로 복제하므로 화면 요소는 매번 다시 잡고, 프레임 이미지만 한 번 불러 둠
    IN.scenes = JSON.parse(p.querySelector(".cor-scenes").textContent);
    IN.cv = p.querySelector(".cor-frames"); IN.ctx = IN.cv.getContext("2d");
    IN.cap = p.querySelector(".cor-scene"); IN.p = p;
    if (IN.imgs) return;
    const n = +p.dataset.frames, path = p.dataset.path;
    IN.imgs = Array.from({ length: n }, (_, i) => { const im = new Image(); im.decoding = "async"; im.src = `${path}${String(i + 1).padStart(3, "0")}.jpg`; im.decode?.().catch(() => {}); return im; });
    IN.imgs.forEach((im, i) => im.onload = () => { if (Math.round(IN.f) === i) IN.drawn = -1; });
  }
  function insideDraw(i) {
    const im = IN.imgs[i];
    if (IN.drawn === i || !im?.naturalWidth) return;
    IN.drawn = i; IN.ctx.drawImage(im, 0, 0, IN.cv.width, IN.cv.height);
  }
  const sceneAlpha = (s, f, F = 6) => f < s.from - F || f > s.to + F ? 0 : f < s.from ? (f - s.from + F) / F : f > s.to ? 1 - (f - s.to) / F : 1;
  function insideText(f) {
    let best = -1, a = 0;
    IN.scenes.forEach((s, i) => { const x = sceneAlpha(s, f); if (x > a) { a = x; best = i; } });
    if (best !== -1 && best !== IN.scene) {
      const s = IN.scenes[best];
      IN.cap.querySelector("h2").textContent = s.title;
      IN.cap.querySelector("p").innerHTML = s.sub;
      IN.cap.classList.toggle("tr", s.pos === "tr");
      IN.scene = best;
      blink([IN.cap], 120, IN.p);                 // 장면이 바뀔 때마다 글리프로 강조
    }
    IN.cap.style.opacity = a;
    IN.cap.style.translate = `0 ${(1 - a) * 14}px`;
  }
  function insideTick(now) {
    if (IN.auto) {   // → · 스페이스: 다음 장면까지 24fps 로 천천히 재생
      const k = Math.min(1, (now - IN.auto.t0) / IN.auto.ms);
      IN.goal = IN.auto.from + (IN.auto.to - IN.auto.from) * k;
      if (k >= 1) IN.auto = null;
      IN.f = IN.goal;
    } else {
      IN.f += (IN.goal - IN.f) * .14;
      if (Math.abs(IN.goal - IN.f) < .01) IN.f = IN.goal;
    }
    insideDraw(Math.round(IN.f));
    insideText(Math.round(IN.f) + 1);
    IN.raf = requestAnimationFrame(insideTick);
  }
  const LAST = () => IN.imgs.length - 1;
  const holdOf = s => s.hold ? s.hold - 1 : Math.round((s.from + Math.min(s.to, s.from + 18)) / 2) - 1;   // 장면 글자가 다 보이는 프레임
  function insideStep(dir) {   // 돌려주는 값: 장 안에서 처리했으면 true, 끝이라 다음/앞 장으로 넘겨야 하면 false
    const f = IN.auto ? IN.auto.to : IN.goal;
    const stops = [...IN.scenes.map(holdOf), LAST()];
    const to = dir > 0 ? stops.find(s => s > f + .5) : [0, ...stops].reverse().find(s => s < f - .5);
    if (to === undefined) return false;
    IN.auto = null; IN.goal = to;   // 앞·뒤 모두 같은 감속(텐션)으로 다음 장면에 멈춤
    return true;
  }
  function insideEnter(p) {
    insideLoad(p);
    IN.f = IN.goal = 0; IN.scene = -1; IN.auto = null; IN.drawn = -1; IN.cap.style.opacity = 0;
    cancelAnimationFrame(IN.raf); IN.raf = requestAnimationFrame(insideTick);
  }
  // 휠 · 키는 덱보다 먼저 받아서, 내부 장에 있는 동안은 장을 넘기지 않고 프레임을 감음 (처음·끝에서만 장이 넘어감)
  // 끝(처음)에 닿은 뒤 계속 굴리면 다음(앞) 장으로. 트랙패드 관성 때문에 넘긴 직후 잠깐은 휠을 삼켜 두 장씩 넘어가지 않게 함
  let edgeAt = 0, over = 0, swallow = 0;
  addEventListener("wheel", e => {
    if (Date.now() < swallow) { e.stopPropagation(); return; }
    if (!cur?.classList.contains("cor-inside") || !IN.imgs) return;
    e.stopPropagation();
    const atEnd = IN.goal >= LAST() && e.deltaY > 0, atStart = IN.goal <= 0 && e.deltaY < 0;
    if (atEnd || atStart) {
      if (!edgeAt) { edgeAt = Date.now(); over = 0; }
      over += Math.abs(e.deltaY);
      if (Date.now() - edgeAt > 350 && over > 160) {
        edgeAt = 0; over = 0; swallow = Date.now() + 1100;
        dispatchEvent(new KeyboardEvent("keydown", { key: atEnd ? "ArrowRight" : "ArrowLeft", bubbles: true }));
      }
      return;
    }
    edgeAt = 0; IN.auto = null;
    IN.goal = Math.max(0, Math.min(LAST(), IN.goal + e.deltaY * .06));
  }, { capture: true, passive: true });
  addEventListener("keydown", e => {
    if (!cur?.classList.contains("cor-inside") || !IN.imgs) return;
    const fwd = ["ArrowRight", "ArrowDown", " ", "PageDown", "Enter"].includes(e.key), back = ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key);
    if ((fwd || back) && insideStep(fwd ? 1 : -1)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // ── 앱 × 3D: 오른쪽 실제 NOCTA 앱이 쓰는 부풀림 값(--inf, 0~1)을 읽어 왼쪽 3D 뷰어로 보냄 ──
  // 앱의 COR 타일에서 부풀림을 조절해도, 홈의 Synk 처럼 앱 안에서 값이 바뀌어도 모델이 그대로 따라감
  function linkRun(p) {
    const app = p.querySelector(".cor-appframe"), viewer = p.querySelector("iframe.viewer3d");
    let last = -1;
    const tick = () => {
      if (!p.classList.contains("is-on")) return;
      try {
        const v = parseFloat(app.contentDocument?.documentElement.style.getPropertyValue("--inf"));
        if (!isNaN(v) && Math.abs(v - last) > .001) { last = v; viewer?.contentWindow?.postMessage({ nocta: "stretch", v }, "*"); }
      } catch (e) {}
      linkRAF = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(linkRAF); tick();
  }

  // ── GUI: 실제 앱 화면을 정해진 화면(data-screen)으로 — 앱이 로딩 화면을 끝낸 뒤에도 한 번 더 맞춤 ──
  function guiScreens(p) {
    p.querySelectorAll("iframe[data-screen]").forEach(fr => {
      const set = () => { try { const w = fr.contentWindow; if (typeof w.go === "function" && w.location.hash !== "#" + fr.dataset.screen) w.go(fr.dataset.screen); } catch (e) {} };
      [300, 1500, 3000].forEach(ms => setTimeout(() => p.classList.contains("is-on") && set(), ms));
      fr.addEventListener("load", () => setTimeout(set, 1500), { once: true });
    });
  }

  // ── 크기 소·중·대: 모듈 → 바디 → 패브릭 한 겹씩 (data-st). 아래 단계 글자를 누르면 그 단계로 ──
  function layers(p) {
    layT.forEach(clearTimeout); layT = [];
    const set = st => { p.dataset.st = st; const li = p.querySelector(`.cor-stages li[data-l="${st}"]`); if (li) blink([li], 200, p); };
    if (REDUCED) { set(3); return; }
    p.dataset.st = 0;
    LAYER_MS.forEach((ms, i) => layT.push(setTimeout(() => set(i + 1), ms)));
    p.querySelectorAll(".cor-stages li").forEach(li => li.onclick = e => { e.stopPropagation(); layT.forEach(clearTimeout); set(+li.dataset.l); });
  }

  // iframe(3D 뷰어 · 앱)은 섹션을 열 때 한꺼번에 부르면 오프닝 영상이 끊김 → 그 장 바로 앞 장에서 미리 부름
  const lazyFrames = el => el?.querySelectorAll?.("iframe[data-cor-src]").forEach(f => { if (!f.getAttribute("src")) f.src = f.dataset.corSrc; });
  function enter(p, fx) {
    lazyFrames(p); lazyFrames(p.nextElementSibling);
    if (fx !== "cut") glyphs(p, p.classList.contains("cor-hero") ? 4200 : fx === "down" ? DOWN_MS + 150 : 750);   // 넘김이 끝나고 글자가 올라온 뒤에 깜빡임
    videos(p).forEach(play);
    if (p.classList.contains("cor-size")) layers(p);
    if (p.classList.contains("cor-inside")) insideEnter(p);
    if (p.classList.contains("cor-link")) linkRun(p);
    if (p.classList.contains("cor-gui")) guiScreens(p);
  }
  function leave(p) {
    videos(p).forEach(v => v.pause());
    glT.forEach(clearTimeout); glT.clear(); layT.forEach(clearTimeout);
    if (p.classList.contains("cor-inside")) { cancelAnimationFrame(IN.raf); IN.auto = null; }
    cancelAnimationFrame(linkRAF);
  }

  new MutationObserver(() => {
    const on = track.querySelector(":scope > .pane.cor.is-on");
    sheet.classList.toggle("cor-light", !!on?.classList.contains("on-light"));   // 흰 배경 장에서는 머리글을 남색으로
    if (on === cur) return;
    const prev = cur;
    if (prev) leave(prev);
    cur = on;
    if (!on) { delete sheet.dataset.corfx; return; }
    // 넘김 방식: .fx-down 장으로 갈 때만 내려가기, 나머지는 흐림
    const cutFrom = on.dataset.cutFrom;   // 정해진 앞 장에서 올 때는 넘김 효과 없이 바로 바뀜 (3D 이어 움직임 · 콜라보 로고 고정)
    const fx = cutFrom && prev?.matches?.(cutFrom) ? "cut" : on.classList.contains("fx-down") && !REDUCED ? "down" : "blur";
    sheet.dataset.corfx = fx;
    track.querySelectorAll(":scope > :is(.cor-out, .cor-prev)").forEach(o => o.classList.remove("cor-out", "cor-prev"));
    clearTimeout(outT); clearTimeout(prevT);
    if (prev?.isConnected && fx === "cut") { /* 넘김 없음 */ }
    else if (prev?.isConnected) {
      if (fx === "down") { prev.classList.add("cor-out"); outT = setTimeout(() => prev.classList.remove("cor-out"), DOWN_MS + 50); }
      else { prev.classList.add("cor-prev"); prevT = setTimeout(() => prev.classList.remove("cor-prev"), BLUR_MS); }   // 새 장이 앞 장 위에서 선명해지는 동안 앞 장을 남겨 둠
    } else if (!REDUCED) {                                     // 타일을 막 열었을 때: 첫 장이 흐림에서 시작
      on.classList.add("cor-from");
      requestAnimationFrame(() => requestAnimationFrame(() => {
        on.classList.add("cor-from-run"); on.classList.remove("cor-from");
        setTimeout(() => on.classList.remove("cor-from-run"), 1900);
      }));
    }
    enter(on, fx);
  }).observe(track, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
})();
