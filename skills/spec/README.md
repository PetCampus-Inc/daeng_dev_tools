# /knockdog:spec

`/knockdog:figma-to-md`로 추출한 md와 노션 PRD를 대조해 작업문서 초안과 기획자 질문 목록을 만듭니다.

## 준비
노션 PRD를 직접 찾게 하려면 Notion MCP를 추가하고 `/mcp` → notion에서 로그인합니다.
```
claude mcp add --scope user --transport http notion https://mcp.notion.com/mcp
```
없으면 `docs/product/`에 내보낸 PRD md를 읽습니다.

## 사용법
```
/knockdog:spec KD3-658                      # PRD를 티켓 번호로 검색
/knockdog:spec KD3-720 KD3-658 KD3-660      # 작업 티켓과 PRD 티켓이 다를 때
/knockdog:spec KD3-658 <노션 링크>          # 검색이 안 될 때
```
- 피그마와 PRD가 다르면 피그마를 따르고, 차이는 기획자 확인 목록에 남깁니다.
- 결과는 `docs/works/`와 `docs/product/`에 저장됩니다. 커밋에 넣지 않으려면 `.gitignore`에 추가합니다.
- 구현과 커밋은 하지 않습니다.
