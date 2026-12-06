---
name: figma-to-md
description: 피그마 링크를 받아 Chrome에서 열고, 보기 권한만 있으면 내 드래프트로 복제한 뒤 Spec Export와 같은 형식의 md(텍스트·디스크립션·주석)를 ~/Downloads에 저장한다. "/knockdog:figma-to-md <링크>", "피그마 뽑아줘", "이 피그마 md로 추출해줘"처럼 피그마 화면 명세를 파일로 받아야 할 때 사용한다. 작업문서까지 필요하면 /knockdog:plan이 이 스킬을 대신 실행한다.
---

# figma-to-md: 피그마 링크 → Spec Export md

입력: `$ARGUMENTS`

## 입력 해석
- `figma.com/design/` 또는 `figma.com/file/` 링크가 없으면 진행하지 말고 링크를 묻는다.
- 링크의 `node-id`(예: `48-9707`)가 추출 범위다. 없으면 링크가 열린 페이지 전체를 뽑는다.
- `--desc`가 있으면 디스크립션만 뽑는다: 이름에 `Description`/`디스크립션`이 들어간 프레임·그룹 안의 텍스트, 주석, 컴포넌트 설명(맨 아래 한 번). 화면 문구와 예시 데이터는 빠진다. 파일 이름에 `-desc`가 붙는다.
- `--css`가 있으면 레이아웃 CSS를 포함한다. 백엔드 작업에는 쓰지 않는다.
- `--keep-tab`이 있으면 끝나고 탭을 닫지 않는다.
- `--keep-copy`가 있으면 추출 후 복제본을 지우지 않는다.

## 준비
- `anthropic-skills:chrome-browser` 스킬 규칙을 따른다. Chrome 도구를 한 번의 ToolSearch로 불러온다: `tabs_context_mcp, tabs_create_mcp, tabs_close_mcp, navigate, computer, javascript_tool`.
- Chrome 확장이 연결되지 않았거나 Figma에 로그인되어 있지 않으면 멈추고 사용자에게 알린다.
- 스크립트 생성기: 이 스킬 폴더 기준 `scripts/browser/build.py`.

## 순서

### 1. 원본 열기
- `tabs_context_mcp` 후 새 탭을 만들고 링크로 이동한다.
- 몇 초 기다린 뒤 `javascript_tool`로 `typeof window.figma`를 확인한다. 로딩이 느릴 수 있으니 `"undefined"`이면 5초 간격으로 두 번 더 본다.
  - `"object"`: 편집 권한이 있는 파일이다. 복제하지 않고 4단계로 간다.
  - 계속 `"undefined"`: 보기 전용이다. 2단계로 간다.

### 2. 내 드래프트로 복제
- 화면 왼쪽 위 파일 이름 옆의 펼침 버튼을 눌러 메뉴를 연다. 스크린샷으로 위치를 확인하고 누른다.
- `Duplicate to your drafts`를 누른다. 메뉴에 없으면 원본 소유자가 복사를 막아 둔 것이다. 멈추고 "Viewers can copy, share, and export" 설정을 켜 달라고 요청하라고 안내한다.
- "Where do you want your duplicate?" 창이 뜨면 사용자 개인 팀을 고른다. 회사 팀을 고르면 복제본이 팀원에게 보이므로, 어느 쪽이 개인 팀인지 확실하지 않으면 팀 이름을 보여 주고 묻는다. 한 번 정해지면 같은 대화에서는 다시 묻지 않는다.
- `Duplicating file…` 뒤에 `(Copy)` 제목의 새 탭이 열린다. `tabs_context_mcp`로 새 탭 ID를 찾는다. 10초 안에 안 보이면 한 번 더 기다린다.

### 3. 복제본 확인
- 복제본 탭에서 `typeof window.figma`가 `"object"`인지 확인한다.
- 복제본의 노드 ID는 원본과 같다. 원본 링크의 `node-id`를 그대로 쓴다.

### 4. 추출
- `python3 <build.py> --node <node-id>` (없으면 `--node` 생략, `--desc`·`--css` 요청 시 그대로 추가)를 실행해 스크립트를 출력받는다.
- 출력된 스크립트 전체를 한 글자도 바꾸지 않고 `javascript_tool`의 text로 보낸다. 줄이기, 주석 빼기, 안 쓰는 함수 빼기, 다시 쓰기 모두 금지다. 스크립트가 길어서 그대로 보낼 수 없으면 멈추고 사용자에게 알린다.
- 스크립트는 실행 전에 자기 내용이 `build.py`가 만든 것과 같은지 길이와 해시로 확인한다. 스크립트가 `await`로 시작하므로 결과가 바로 돌아온다.
- 결과
  - `{ ok: true, fileName, lines, path }`: 브라우저가 `~/Downloads/<fileName>`으로 다운로드한다. `path`는 추출한 요소부터 상위 섹션까지의 이름이다.
  - `SCRIPT_MODIFIED`: 보낸 스크립트가 `build.py` 출력과 다르다. 추출은 실행되지 않았다. `build.py`를 다시 실행해 출력 그대로 한 번 더 보낸다. 또 실패하면 멈추고 알린다.
  - `NO_FIGMA_API`: 아직 로딩 중이거나 편집 권한이 없다. 5초 뒤 한 번 더 시도하고, 그래도 안 되면 멈춘다.
  - `NODE_NOT_FOUND`: 링크의 노드가 복제본에 없다. 페이지 전체로 다시 뽑을지 묻는다.
- 마크다운 본문을 `javascript_tool` 결과로 받으려 하지 않는다. 도구가 내용을 가리는 경우가 있다.

### 5. 확인과 정리
- `~/Downloads/<fileName>`이 생겼는지 확인한다. 같은 이름이 이미 있었으면 Chrome이 ` (1)`을 붙이므로 수정 시각으로 이번 파일을 고른다. `범위`의 노드 ID가 링크와 같은지 보고 앞부분을 보여 준다.
- 2단계에서 복제했고 `--keep-copy`가 없으면 복제본을 휴지통으로 옮긴다. 이 동작은 사용자가 기본으로 정해 둔 것이라 따로 묻지 않는다.
  - 아래를 모두 만족할 때만 진행한다. 하나라도 어긋나면 지우지 말고 보고만 한다.
    - md 파일이 `~/Downloads`에 생긴 것을 확인했다.
    - 대상 탭이 이번 실행의 2단계에서 열린 복제본 탭이다.
    - 탭 URL의 파일 키가 원본 링크의 파일 키와 다르다.
    - 탭 제목이 `(Copy)`로 끝나고, 왼쪽 위에 `Drafts`가 보인다.
  - 복제본 탭에서 파일 이름 옆 펼침 버튼(`Edit file menu`)을 누르고 `Move to trash`를 누른다. 메뉴 항목은 `find`로 찾아 ref로 누르면 확실하다.
  - "Move file to trash" 창의 파일 이름이 복제본 이름과 같은지 보고 `Move file to trash`를 누른다.
  - 탭이 Recents로 넘어가면 성공이다.
  - 휴지통 비우기나 영구 삭제는 하지 않는다. 휴지통에서는 복구할 수 있다.
- 편집 권한이 있어 복제하지 않은 파일은 절대 지우지 않는다.
- `--keep-tab`이 없으면 이 스킬이 연 탭을 닫는다.

## 보고
- 저장한 파일 경로, 줄 수, 추출 범위, 상위 섹션 이름(`path`)
- 복제를 했다면 복제본 이름과 처리 결과(휴지통으로 옮김 / `--keep-copy`로 남김 / 조건이 안 맞아 남김과 그 이유)
- `/knockdog:plan`이 실행한 경우에는 보고로 끝내지 말고 plan의 다음 단계를 이어서 진행한다.

## 주의
- 피그마 댓글은 추출되지 않는다.
- Figma 메뉴 위치나 문구가 바뀌어 클릭이 2~3번 실패하면 멈추고 사용자에게 알린다.
- 복제는 화면 클릭으로만 한다. Figma 내부 API를 직접 호출하지 않는다.
