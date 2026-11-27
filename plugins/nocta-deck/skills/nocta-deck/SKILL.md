---
name: nocta-deck
description: NOCTA 디자인 시스템으로 1920×1080 인터랙티브 HTML 발표자료(덱, 슬라이드, 프레젠테이션, 발표자료)를 만들거나 고칠 때 사용. 탄력 모션, 유리 폴더(<ds-folder>), 가장자리 굴절(<ds-lens>) 부품 포함. 디자인 시스템 자체에 부품·프리셋을 추가할 때도 사용.
---

# NOCTA Deck

이 스킬의 기준 폴더(스킬을 불러올 때 표시되는 "Base directory")를 `SKILL_DIR`이라 한다.
시스템 파일은 `SKILL_DIR/system/` 에 있다. 경로를 하드코딩하지 말고 항상 이 기준으로 찾는다 (Windows·macOS 공통).

## 새 덱 만들 때 (토큰 절약 순서)
1. `SKILL_DIR/system/DESIGN.md` **만** 읽는다. tokens.css / deck.css / deck.js / components 는 읽지 않는다.
2. 덱 폴더를 만든다: `node "SKILL_DIR/system/new-deck.js" "<덱 폴더>" "<제목>"`
   → `<덱 폴더>/index.html`(시작 템플릿) + `<덱 폴더>/ds/`(시스템 사본) + `assets/` 생성. 덱 폴더만 옮기면 어디서든·오프라인에서도 열린다.
3. `index.html` 에 슬라이드 내용만 채운다: 클래스 + `data-anim` / `data-step` / 컴포넌트 태그. **CSS·JS를 새로 쓰지 않는다.** 이미지는 `assets/`.
4. 확인은 마지막에 한 번: `node "SKILL_DIR/system/serve.js" "<덱 폴더>" 5181` → http://localhost:5181 에서 각 슬라이드를 한 번씩 본다. 매 단계 스크린샷을 찍지 않는다.
5. 브라우저 패널 스크린샷은 DPR 때문에 잘려 보일 수 있으니 배치는 getBoundingClientRect로 확인한다.

## 기존 덱을 최신 시스템으로
`node "SKILL_DIR/system/new-deck.js" "<덱 폴더>" --update` — `ds/` 만 교체. 덱의 시스템 버전은 `ds/VERSION`.

## 시스템을 고칠 때
- 원본은 플러그인 저장소(`nocta-deck` git 저장소)의 `plugins/nocta-deck/skills/nocta-deck/system/` 이다. 설치된 플러그인 캐시를 직접 고치지 말고 저장소에서 고친 뒤 커밋·푸시하고 `claude plugin update nocta-deck@nocta` 로 반영한다.
- 브랜드 값은 `tokens.css`, 모션 프리셋/부품 스타일은 `deck.css`, 새 인터랙션은 `components/ds-*.js` (웹 컴포넌트, light DOM).
- 바꾸거나 추가한 것은 반드시 `DESIGN.md` 해당 항목에 한 줄로 반영하고 저장소의 `examples/demo.html` 에 견본을 넣는다. 플러그인 `version`(plugin.json, marketplace.json)을 올린다.
- Figma 모션을 가져올 때: 먼저 `use_figma`로 대상 하위 레이어 전체의 `effects`(GLASS, blur 등)를 읽는다 — `get_design_context`는 효과를 빠뜨린다.

## 사용자 선호
- 모션 성격: 탄력 있고 화려하고 인터랙티브.
- 토큰 효율 중시 — 정밀 검증은 사용자가 원할 때만.
