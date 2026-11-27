# NOCTA Deck

NOCTA 디자인 시스템으로 1920×1080 인터랙티브 HTML 발표자료를 만드는 Claude Code 플러그인 (마켓플레이스 `nocta`).

- 탄력 모션 프리셋 (`data-anim`, `data-spring="bounce|wobble"`, 단계 등장 `data-step`)
- `<ds-folder>` — 마우스에 반응하는 유리 폴더 (Figma 원본 모션)
- `<ds-lens>` — 가장자리 Glass 굴절·반사·색 분산 (녹화 실측 곡선)
- 사용법 요약: [`plugins/nocta-deck/skills/nocta-deck/system/DESIGN.md`](plugins/nocta-deck/skills/nocta-deck/system/DESIGN.md)
- 견본: [`examples/demo.html`](examples/demo.html) (시스템 데모) · [`examples/glass-folder/`](examples/glass-folder/index.html) (Figma Glass Folder 재현) · [`examples/show-carousel/`](examples/show-carousel/index.html) (Figma 캐러셀 + Glass 굴절)

## 새 컴퓨터(맥·윈도우)에 설치

Node.js와 git이 필요하다. 터미널에서:

```sh
claude plugin marketplace add <이 저장소의 GitHub 주소 또는 owner/repo>
claude plugin install nocta-deck@nocta
```

비공개 저장소면 그 컴퓨터에서 git이 GitHub에 로그인돼 있어야 한다.
그다음 Claude Code에서 "발표자료 만들어줘"라고 하면 `nocta-deck` 스킬이 자동으로 쓰인다.

### 말투 설정(찌미)도 옮기려면
`setup/CLAUDE.md` 를 그 컴퓨터의 `~/.claude/CLAUDE.md` 로 복사한다 (이미 있으면 내용을 합친다).

## 업데이트

- 시스템 수정: 이 저장소의 `plugins/nocta-deck/skills/nocta-deck/system/` 을 고치고, `plugin.json`·`marketplace.json` 의 `version` 을 올린 뒤 커밋·푸시.
- 각 컴퓨터에서 받기: `claude plugin marketplace update nocta` → `claude plugin update nocta-deck@nocta` (Claude Code 재시작 후 적용)
- 기존 덱에 반영: `node <시스템 폴더>/new-deck.js <덱 폴더> --update`

## 견본 미리보기

```sh
node plugins/nocta-deck/skills/nocta-deck/system/serve.js . 5181
```
→ http://localhost:5181
