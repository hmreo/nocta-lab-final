# NOCTA LAB Final

기초제품디자인 기말 발표용 **NOCTA LAB 최종 발표자료** 저장소입니다. 팀원들이 함께 고치고 업데이트합니다.

**▶ 발표자료 바로 보기: https://hmreo.github.io/nocta-lab-final/examples/final-deck/**
(main에 반영되면 1~2분 뒤 자동으로 갱신됩니다.)

- **처음 참여한다면:** [`필독.md`](필독.md)를 먼저 읽어 주세요.
- **작업 규칙:** [`CLAUDE.md`](CLAUDE.md)에 있습니다. Claude가 자동으로 읽고 따릅니다.

## 발표자료

- 위치: [`examples/final-deck/`](examples/final-deck/index.html)
- 1920×1080 인터랙티브 HTML 발표자료입니다.
- 챕터 구성:
  - WHY SLEEP
  - WHY NOT
  - NOCTA LAB 브랜딩
  - 아이템: HYPNOS(배상준), SONNO PRO(권재현), COR(강현명)
- COR 3D 뷰어: [`examples/final-deck/cor/`](examples/final-deck/cor/index.html)

| 파일 | 내용 |
|---|---|
| `content.js` | 문구, 타일, 데이터 |
| `index.html` | 슬라이드 내용 (`<template id="pages">`) |
| `css/main.css` | 스타일 |
| `js/main.js` | 오프닝, 홈 화면, 동작 |

## 미리보기

Claude에게 **"발표자료 띄워줘"**라고 하면 됩니다. 직접 켤 때는 아래 명령을 씁니다.

```sh
node plugins/nocta-deck/skills/nocta-deck/system/serve.js . 5181
```

그다음 http://localhost:5181/examples/final-deck/index.html 을 엽니다.

## 디자인 시스템

- 발표자료 디자인 규칙은 `plugins/nocta-deck/`의 플러그인(`nocta-deck@nocta`)에 있습니다.
- 사용법은 [`DESIGN.md`](plugins/nocta-deck/skills/nocta-deck/system/DESIGN.md)에 있습니다.
- 이 폴더를 고치면 `plugin.json`과 `.claude-plugin/marketplace.json`의 `version`도 함께 올려 주세요.
