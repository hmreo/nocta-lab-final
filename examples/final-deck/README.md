# NOCTA LAB · 3조 최종발표

`index.html` 을 **더블클릭**하면 열린다. (Chrome 권장, 1920×1080 기준으로 화면에 맞춰 늘어남)

## 발표 조작
| 키 | 동작 |
|---|---|
| → / Space / 클릭 | 히어로 시작 → 다음 장 |
| ← | 이전 장 |
| ESC | 열린 타일 닫기 / 멤버 패널 닫기 |
| M | 멤버 패널 열기·닫기 (오른쪽 위 버튼과 같음) |
| F | 전체화면 |

- 히어로는 청중 입장하는 동안 알림이 계속 쌓이며 반복된다. → 를 누르면 연출 시작 (연출 중 한 번 더 누르면 건너뜀)
- 히어로 없이 바로 홈부터: 주소 끝에 `#home` 붙이기 → `index.html#home`

## 폴더
```
index.html      화면 뼈대 + 발표 페이지(<template id="pages">) + 멤버 패널
content.js      ★ 내용: 타일 제목·설명, 타일 빛 색, 도트 로고, 히어로 알림, 심박
css/main.css    화면 스타일 (히어로 · 홈 타일 · 시트 · 멤버 패널)
css/lab.css     페이지 안 부품 스타일 (kicker, hx, g 카드, bars …)
css/tokens.css  NOCTA 색 · 글꼴 · 크기
js/main.js      엔진 (히어로 연출, 타일 펼침 스프링, 호버, 멤버 패널) — 보통 안 건드림
js/lab.js       배경 도트 엔진
js/logo-data.js 로고를 데이터로 넣어둔 것 (아래 '로고 바꾸기')
assets/         이미지 (사진, 렌더, 아이폰 프레임, 로고)
app/            NOCTA 앱 (NOCTA LAB 타일 2장째에서 시연)
```

## 자주 하는 수정

**타일 제목 · 설명 바꾸기** → `content.js` 의 `SECTIONS`
```js
{ k: "cor", row: "item", name: "COR", desc: "안고 눕기만 하면 SYNK" },
```
`k` 는 index.html 의 `<section data-k="cor">` 와 짝이다. 바꾸지 말 것.

**발표 페이지 글 · 사진 바꾸기** → `index.html` 의 `<!-- ▼ COR · 강현명 -->` 같은 표시 아래
- `<div class="pane"> … </div>` 하나가 한 장. 복사해서 붙이면 장이 늘고, 지우면 줄어든다 (쪽수·진행바 자동)
- 사진은 `assets/` 에 넣고 `src="assets/파일이름.jpg"`
- `data-in` 붙은 것만 순서대로 떠오른다. `style="--i:3"` 숫자가 클수록 늦게
- `<em>강조</em>` 는 제목 안에서 라임색

**타일 빛 색 바꾸기** → `content.js` 의 `AURA` — `[아래 왼쪽, 아래 오른쪽, 위]` 세 색

**도트 로고 고치기** → `content.js` 의 `G`
- `L` 라임 큰 점 · `O` 큰 점 · `o` 중간 점 · `:` 작은 점 · 나머지는 흐린 격자 점
- `grid(가로칸, 세로칸, { O: [[열, 행], …] })` 로 점 위치를 찍는다. `span(행, 시작열, 끝열)` = 한 줄 채우기

**히어로 알림 바꾸기** → `content.js` 의 `NOTI` — `["앱 이름", "아이콘 색", "제목", "내용"]`

**멤버 정보 바꾸기** → `index.html` 의 `<div class="members">` 안 (사진은 `assets/m-*.jpg`)

**앱 시연 QR 바꾸기** → 지금은 가짜 QR 모양. 앱을 배포한 뒤 QR 이미지를 `assets/qr.png` 로 넣고,
index.html 의 `<div class="qr" id="qr"></div>` 를 `<img class="qr" src="assets/qr.png" alt="">` 로 바꾸면 된다.

**로고 바꾸기** → `assets/nocta-logo.png` 교체 후 터미널에서 (이 폴더 안에서):
```bash
printf '/* 로고 데이터 */\nwindow.NOCTA_LOGO = "data:image/png;base64,%s";\n' "$(base64 -i assets/nocta-logo.png)" > js/logo-data.js
```
(로고는 투명 배경 PNG, 점들이 서로 떨어져 있어야 히어로에서 점으로 조립된다)

## 알아둘 것
- 글꼴(Pretendard, Poppins, DM Mono)은 인터넷에서 불러온다. 오프라인이면 기본 글꼴로 보인다.
- 아이폰 잠금화면 글꼴은 맥에서 SF Pro, 다른 PC에선 Pretendard.
- 수정 후 화면이 안 바뀌면 **Cmd+Shift+R** (강력 새로고침).
- 발표 PC에서 미리 한 번 돌려볼 것. 느리면 Chrome 하드웨어 가속을 켜거나 창 크기를 줄이면 가벼워진다.
