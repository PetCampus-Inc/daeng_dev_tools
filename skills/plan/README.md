# /knockdog:plan

피그마 디스크립션과 노션 PRD를 대조해 작업문서 초안과 기획자 질문 목록을 만듭니다.

## 준비
**피그마**
- Chrome에 Claude in Chrome 확장이 연결되어 있어야 합니다.
- Chrome에서 피그마에 로그인되어 있어야 합니다.

**노션**
1. 터미널에서 Notion MCP를 추가합니다.
   ```
   claude mcp add --scope user --transport http notion https://mcp.notion.com/mcp
   ```
2. Claude Code에서 `/mcp` → notion을 골라 로그인합니다.

Notion MCP를 연결하지 않았다면 PRD를 md로 내보내 `docs/product/`에 넣어 두세요. 파일 이름에 기획 티켓 번호가 있어야 합니다.

## 사용법
작업 브랜치에서 실행합니다.
```
/knockdog:plan <figma-link>   # 처음: 작업문서 만들기
/knockdog:plan                # 이후: 현재 브랜치의 작업문서 갱신
/knockdog:plan --figma        # 피그마만 다시 읽어 갱신
/knockdog:plan --notion       # 노션만 다시 읽어 갱신
```
다시 실행할 때는 작업문서에 적힌 링크를 읽어 이전 사본과 비교하고, 바뀐 점을 작업문서에 반영한 뒤 채팅으로 알려 줍니다.
개발 티켓 하나에 작업문서가 여러 개면 어느 문서를 갱신할지 묻습니다.

필요하면 뒤에 덧붙입니다.
- `KD3-720 KD3-658`: 개발 티켓과 기획 티켓을 직접 지정
- `<노션 링크>`: PRD를 검색하지 않고 이 페이지를 읽기
- `--full`: 디스크립션뿐 아니라 화면 문구까지 추출

## 동작
개발 티켓 번호는 브랜치 이름(`feat/KD3-720-...`)에서, 기획 티켓 번호는 피그마 섹션 이름(`[KD3-658] ...`)에서 찾습니다. 못 찾으면 묻습니다.

| 순서 | 하는 일 | 만들어지는 파일 |
| --- | --- | --- |
| 1 | 피그마 디스크립션을 추출합니다 | `docs/product/figma/KD3-658-figma-<날짜>.md` |
| 2 | 노션에서 PRD를 찾아 읽습니다 | `docs/product/KD3-658-prd-<날짜>.md` |
| 3 | 관련된 기존 코드와 테이블을 찾습니다 | |
| 4 | 피그마, PRD, 기존 코드를 대조해 작업문서를 씁니다 | `docs/works/KD3-720-<작업 이름>.md` |
| 5 | 모호하거나 빠진 내용을 질문으로 정리합니다 | `docs/works/KD3-720-planner-questions.md` |

- 피그마와 PRD가 다르면 피그마를 따르고, 차이는 기획자 질문 목록에 남깁니다.
- 커밋에 넣지 않으려면 위 폴더를 `.gitignore`에 추가합니다.
- 구현과 커밋은 하지 않습니다.
