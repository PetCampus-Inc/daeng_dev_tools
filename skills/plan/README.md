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

티켓 번호는 자동으로 찾고, 못 찾을 때만 묻습니다.

| 티켓 | 찾는 곳 | 쓰는 곳 |
| --- | --- | --- |
| 개발 티켓 | 브랜치 이름 (`feat/KD3-720-...`) | 작업문서 이름 |
| 기획 티켓 | 피그마 섹션 이름 (`[KD3-658] ...`) | PRD 검색 |

직접 지정할 수도 있습니다.

| 입력 | 설명 |
| --- | --- |
| `KD3-720 KD3-658` | 개발 티켓, 기획 티켓 순서로 지정합니다 |
| `<노션 링크>` | PRD를 검색하지 않고 이 페이지를 읽습니다 |
| `--full` | 디스크립션뿐 아니라 화면 문구까지 추출합니다 |

## 결과
| 위치 | 내용 |
| --- | --- |
| `docs/works/` | 작업문서 초안, 기획자 질문 목록 |
| `docs/product/` | PRD 사본 |
| `docs/product/figma/` | 피그마 추출 사본 |

- 피그마와 PRD가 다르면 피그마를 따르고, 차이는 기획자 질문 목록에 남깁니다.
- 커밋에 넣지 않으려면 위 폴더를 `.gitignore`에 추가합니다.
- 구현과 커밋은 하지 않습니다.
