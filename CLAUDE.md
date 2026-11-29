# 팀 작업 규칙 (nocta-lab-final)

이 저장소는 여러 팀원이 함께 고친다. 팀원 대부분은 GitHub와 터미널을 모른다. Claude는 아래 규칙을 항상 지킨다.

- 설명은 쉬운 말로 하고, Git 용어는 꼭 필요할 때만 짧게 풀어서 쓴다.
- 팀원이 직접 해야 하는 일(브라우저 로그인, 권한 승인)만 팀원에게 맡기고, 나머지는 Claude가 처리한다.
- 처음 환경을 준비하는 방법은 `필독.md`에 있다.

## 세션을 시작할 때

1. `git status`로 상태를 확인한다.
2. 저장하지 않은 수정이 없으면 `git switch main`과 `git pull`로 최신 상태를 받는다.
3. 이전 작업 브랜치가 남아 있으면, 그 작업을 이어서 할지 팀원에게 묻는다.
4. 디자인 시스템 플러그인을 최신으로 받는다: `claude plugin marketplace update nocta`와 `claude plugin update nocta-deck@nocta`.

## 말과 할 일

### "최신으로 받아줘"
- 작업 중인 브랜치가 없으면 `git switch main`과 `git pull`을 한다.
- 작업 중인 브랜치가 있으면 그 브랜치에서 `git pull origin main`으로 main의 최신 내용을 합친다.

### "발표자료 띄워줘"
- `.claude/launch.json`의 `deck` 설정으로 미리보기를 연다.
- 주소는 `http://localhost:5181/examples/final-deck/index.html`이다.

### 고쳐 달라는 요청
1. 고치기 전에, main 위에 있다면 새 브랜치를 만든다.
   - 이름은 `<GitHub아이디>/<작업내용-영문>` 형식이다 (예: `minji/cor-copy`).
2. 디자인은 `nocta-deck` 플러그인 스킬의 규칙을 따른다.
3. 고친 뒤에는 미리보기에서 확인한다.

### "올려줘"
1. 바뀐 파일을 팀원에게 쉬운 말로 요약해 보여준다.
2. 커밋하고 브랜치를 push한다.
3. 이 브랜치에 PR이 없으면 `gh pr create --base main`으로 PR을 연다.
   - 제목과 설명은 한국어로 쓴다.
   - 설명에는 무엇을, 왜, 어느 슬라이드에서 바꿨는지 적는다.
4. PR 링크를 팀원에게 알려준다.

### "내 요청 어떻게 됐어?"
- `gh pr view`와 `gh pr view --comments`로 확인한다.
- 승인, 수정 요청, 합쳐짐 중 어느 상태인지 쉽게 알려준다.
- 이미 합쳐졌다면 `git switch main`과 `git pull`로 정리한다.

## 절대 하지 않을 것

- main에 직접 커밋하거나 push하지 않는다. 저장소 관리자(hmreo)가 직접 "main에 바로 올려줘"라고 한 경우만 예외다.
- PR을 직접 merge하지 않는다. 관리자가 확인하고 합친다.
- main은 GitHub에서 보호되어 있어서, 관리자 승인(1명)이 있는 PR로만 합쳐진다.
- `git push --force`, `git reset --hard`처럼 남의 작업이나 기록을 지울 수 있는 명령은 쓰지 않는다.

## 충돌이 났을 때

- 두 사람의 수정을 모두 살리는 쪽으로 정리한다.
- 어느 쪽을 남길지 애매하면 임의로 고르지 않는다. 두 버전을 쉬운 말로 보여주고 팀원에게 묻는다.

## 프로젝트 구조

- 최종 발표자료: `examples/final-deck/`
  - 문구와 데이터: `content.js`
  - 스타일: `css/main.css`
  - 동작: `js/main.js`
  - COR 3D 뷰어: `cor/`
- 디자인 시스템(플러그인 원본): `plugins/nocta-deck/skills/nocta-deck/`
  - 이 폴더를 고치면 플러그인 버전(`plugin.json`, `.claude-plugin/marketplace.json`)도 함께 올린다.
- 같은 파일을 여러 명이 동시에 고치면 충돌이 나기 쉽다. 그러니 맡은 영역만 고친다.
