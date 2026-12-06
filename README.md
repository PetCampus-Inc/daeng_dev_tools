# daeng_dev_tools

팀 공용 개발 도구 모음.

> 공개 레포다. 내부 API 주소, DB 구조, 실제 피그마·노션 링크, 키·토큰, 고객 데이터는 넣지 않는다.

| 경로 | 내용 |
| --- | --- |
| `.claude-plugin/` | 마켓플레이스와 플러그인 정의. 이 레포 자체가 `knockdog` 플러그인이다 |
| `skills/` | `/knockdog:figma`, `/knockdog:spec` 스킬 |
| `figma-spec-export/` | 피그마 플러그인 Spec Export. 선택한 화면의 텍스트·디스크립션(옵션: 레이아웃 CSS)을 md로 내보낸다. `browser/`는 같은 코드를 브라우저에서 돌리는 스크립트 생성기 |

## 흐름
1. 피그마 md 추출 (`~/Downloads/figma-*.md`), 둘 중 하나
   - `/knockdog:figma <피그마 링크>`: Chrome에서 열고, 보기 권한만 있으면 내 드래프트로 복제해서 추출한다
   - 편집 권한이 있으면 피그마 데스크톱에서 화면 선택 → Spec Export → `.md 저장`
2. 백엔드 레포에서 `/knockdog:spec KD3-xxx`
3. 노션 PRD와 피그마를 대조해 `docs/works/`에 작업문서 초안과 기획자 질문서 생성
4. 검토 → 질문 전달 → 구현 지시

피그마가 최종, 피그마에 없는 내용은 PRD를 따른다.

## 설치

### 1. 피그마 플러그인 (선택, 데스크톱 앱 필요)
Plugins → Development → Import plugin from manifest… → `figma-spec-export/manifest.json`

`/knockdog:figma`만 쓸 거면 필요 없다. 대신 Chrome의 Claude 확장(Claude in Chrome)이 연결되어 있고 Figma에 로그인되어 있어야 한다.

### 2. Claude Code 플러그인
```
/plugin marketplace add PetCampus-Inc/daeng_dev_tools
/plugin install knockdog@knockdog-dev-tools
```

### 3. Notion MCP (선택, 각자 설정)
없으면 `docs/product/`에 내보낸 PRD md를 대신 읽는다.
```
claude mcp add --transport http notion https://mcp.notion.com/mcp           # 현재 레포만
claude mcp add --scope user --transport http notion https://mcp.notion.com/mcp  # 모든 프로젝트
```
추가 후 Claude Code에서 `/mcp` → notion → 로그인·승인.

## 사용
```
/knockdog:figma https://www.figma.com/design/...?node-id=48-9707   # 링크의 노드만, node-id 없으면 페이지 전체
/knockdog:figma <링크> --desc                                      # Description 프레임·주석·컴포넌트 설명만
```
보기 전용 파일은 개인 팀 드래프트에 `(Copy)`로 복제해서 추출하고, 끝나면 복제본을 휴지통으로 옮긴다(복구 가능). 남기려면 `--keep-copy`.

```
/knockdog:spec KD3-658                      # PRD를 티켓 번호로 검색
/knockdog:spec KD3-720 KD3-658 KD3-660      # 작업 티켓과 PRD 번호가 다를 때
/knockdog:spec KD3-658 <노션 링크>          # 검색이 안 될 때
```
구현·커밋은 하지 않는다. 결과 검토 후 직접 지시한다.

## 주의
- 피그마 댓글은 플러그인이 읽을 수 없다. 댓글로 정한 내용은 디스크립션이나 PRD에 남긴다.
- 백엔드 레포의 `docs/product/`, `docs/works/`가 git에서 제외되어 있지 않으면 결과물이 커밋 대상이 된다.
