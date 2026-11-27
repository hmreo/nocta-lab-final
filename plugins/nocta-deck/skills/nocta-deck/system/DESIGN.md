# NOCTA Deck System v0.1

1920×1080 인터랙티브 HTML 발표자료용. 브랜드 = NOCTA 앱(`nocta-update`). 성격: **탄력 있고 화려하고 인터랙티브**.
새 덱을 만들 때는 **이 파일만 읽고** `node new-deck.js <덱 폴더> "제목"` 으로 덱을 만든 뒤 `index.html`에 내용만 채운다. CSS/JS를 새로 쓰지 않는다.

## 파일 (이 폴더 = 플러그인의 `skills/nocta-deck/system/`)
| 파일 | 역할 |
|---|---|
| `tokens.css` | 색·글꼴·크기·간격·모션 변수 (브랜드 바꿀 땐 여기만) |
| `deck.css` | 슬라이드 틀, 레이아웃, 타이포, 부품, 모션 프리셋 |
| `deck.js` | 화면 맞춤, 키보드/스와이프, 단계 등장, 순차 지연, tilt/magnet |
| `components/ds-folder.js` | `<ds-folder>` 탄력 폴더 |
| `components/ds-lens.js` | `<ds-lens>` 가장자리 Glass 굴절 |
| `components/ds-nav.js` | `<ds-nav>` 내비게이션 글로우 카드 |
| `templates/starter.html` | 새 덱 시작점 (`ds/` 경로 사용) |
| `new-deck.js` | 새 덱 생성 `node new-deck.js <폴더> "제목"` · 시스템 갱신 `--update` |
| `serve.js` | 미리보기 서버 `node serve.js <덱 폴더> 5181` |

덱 폴더 구조: `index.html` + `ds/`(이 시스템 사본, 버전은 `ds/VERSION`) + `assets/`. 폴더째 옮기면 어디서든 오프라인으로 열린다.
견본 덱은 저장소 루트의 `examples/demo.html`.

## 뼈대
```html
<html lang="ko" data-theme="dark">  <!-- light 가능, 발표 중 T 키로 전환 -->
<main class="deck">
  <section class="slide">            <!-- 1920×1080, 여백 120/96 자동 -->
    <div class="bg-aurora"></div>     <!-- 배경은 slide 바로 아래 -->
    <div class="l-cover"> … </div>
  </section>
</main>
```
키: → Space 다음 · ← 이전 · F 전체화면 · T 테마 · P 진행표시 숨김 · `#3` 으로 3쪽 바로가기.

## 토큰 (자주 쓰는 것)
- 색: `--bg #030622` `--ink #ECECE6` `--ink-strong` `--ink-dim` `--ink-faint` `--accent`(라임 `#C8FF00`) `--violet #7B5CFF` `--pink #FF4FB3` `--blue #3D6BFF` `--cyan #3EE6E0` `--line`
- 글꼴: `--f-sans` Poppins+Pretendard · `--f-mono` DM Mono
- 크기: display 168 · h1 104 · h2 72 · h3 48 · lead 36 · body 28 · small 22 · eyebrow 20(모노 대문자)
- 간격 `--s1…--s9` = 8 16 24 32 48 64 96 128 192 · 모서리 `--r-sm 14` `--r-md 28` `--r-lg 44` `--r-pill`
- 이징: `--spring`(앱 기본) `--pop`(폴더) `--bounce` `--wobble`(linear() 스프링) `--ease` `--sheet`

## 클래스
- 레이아웃: `l-cover`(아래 정렬 표지) `l-center` `l-split`(+`is-wide-left|right`) `l-stack` `l-grid`(`--cols`) `l-full`(여백 무시) · 보조 `stack` `row` `grow` `push-end`
- 타이포: `t-display` `t-h1` `t-h2` `t-h3` `t-lead` `t-body` `t-small` `t-eyebrow` `t-mono` `t-accent` `t-gradient` `t-num`
- 부품: `glass`(유리 카드) `card` `pill`(+`is-accent`) `dot` `rule` `stat`(`<b>`숫자 `<span>`설명) `media`
- 배경: `bg-aurora`(+`is-warm`) `bg-grid`

## 모션 (속성만 붙이면 끝)
- `data-anim="fade-up|fade-down|slide-left|slide-right|pop|zoom-out|spin|blur|wipe|track-in"` — 슬라이드 들어올 때 순서대로 (70ms 간격)
- `data-spring="bounce|wobble"` — 더 튀게
- `data-delay="300"` — 개별 지연(ms)
- `data-split="words|chars"` — 글자/단어 단위 순차 (data-anim과 함께)
- `data-step` — → 누를 때마다 하나씩 (같은 번호 `data-step="2"`는 함께). data-anim 없으면 fade-up
- 마우스: `data-tilt="10"`(기울기 각도) · `data-magnet="30"`(끌림) · `data-press`(누름 탄력)
- 이벤트: `slide:enter` `slide:leave` `slide:step` (각 .slide에서 발생) · `Deck.go(n)` `Deck.next()`

## 컴포넌트
**`<ds-folder>`** — 올림 → 살짝 올라옴, 클릭 → 펼침, 벗어남 → 복귀 (Figma 원본 560/630/586ms, 시차 45ms)
```html
<ds-folder label="Memories" sub="1998-2026" demo color="#FFDD61" style="width:760px">
  <img src="a.jpg" data-name="childhood" data-meta="PNG · 4.8 MB">   <!-- 파일 1~N장 -->
  <img src="s.png" data-sticker style="left:352px; top:438px; width:149px; rotate:-7deg">  <!-- 705×676 좌표 -->
</ds-folder>
```
`demo` = 슬라이드가 보이면 원본 6.4초 시연 반복(마우스 올리면 멈춤) · `open` = 펼친 채 시작 · JS: `.peek() .open() .close() .toggle()`

**`<ds-lens>`** — 가장자리에서 휘고 접혀 반사되는 Glass 굴절 + 색 분산 + 빛 (녹화 실측 곡선)
```html
<ds-lens class="l-full" style="background:#000" edges="x"> …움직이는 내용… </ds-lens>
```
옵션: `edges="x|y|all"` `depth=80` `strength=100` `power=2.3` `splay=.63` `dispersion=.27` `light=-45` `light-intensity=.8`
주의: 내용은 정적이거나 **CSS 애니메이션**이어야 굴절 띠에도 반영됨(JS로 움직이면 띠는 안 따라감).

**`<ds-nav>`** — 원근 도로를 달리는 10초 내비 루프 (Figma "nav-glow" 카메라 곡선·화살표 전환 실측). 직진→우→직진→좌→직진→우
```html
<ds-nav eyebrow="Turn right onto" street="Neftchilar Ave" distance="350 m" style="width:640px"></ds-nav>
```
옵션: `color`(글로우, 기본 `#8C7BFF`) `speed`(배속) · 기본 560×678, 너비만 주면 비율 유지 · 슬라이드 들어올 때 처음부터 재생 · JS: `.play() .pause() .restart()`

## 규칙
- 슬라이드 한 장에 메시지 하나. 제목은 `t-h1` 이하 2줄 이내.
- 강조색(라임)은 한 화면에 한 곳만. 그라데이션 글자는 덱 전체에 1~2번.
- 모든 등장은 data-anim으로. 직접 keyframes 쓰지 말 것(필요하면 deck.css에 프리셋 추가 후 이 문서 갱신).
- 새 부품/프리셋을 만들면 **이 문서에 한 줄 추가**하고 `examples/demo.html`에 견본 추가.
- 움직임 줄이기 설정을 켠 사용자에게는 자동으로 애니메이션이 꺼짐.

## 로드맵
- [ ] GitHub + Pages 배포, 버전 태그
- [ ] 발표용 단일 파일 합치기 스크립트 / 오프라인 캐시(sw.js)
- [ ] 부품 추가 예정 (사용자와 계속 업데이트)
