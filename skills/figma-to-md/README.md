# /knockdog:figma-to-md

피그마 링크의 화면 텍스트, 디스크립션, 주석을 md로 추출해 `~/Downloads/figma-*.md`에 저장합니다.
Figma MCP나 API를 쓰지 않아 무료 플랜에서도, 보기 권한만 있는 파일에서도 쓸 수 있습니다.

## 준비
- Chrome에 Claude in Chrome 확장이 연결되어 있어야 합니다.
- Chrome에서 피그마에 로그인되어 있어야 합니다.

## 사용법
```
/knockdog:figma-to-md https://www.figma.com/design/<파일>?node-id=48-9707
/knockdog:figma-to-md <링크> --desc
```
추출 범위는 링크의 `node-id`로 정해집니다. 피그마에서 요소를 선택하고 Copy link를 하면 그 요소의 `node-id`가 붙습니다.
- 프레임을 선택한 링크: 그 화면만
- 섹션을 선택한 링크: 섹션 안의 화면 전부
- 아무것도 선택하지 않은 링크: 페이지 전체

같은 파일의 링크라도 `node-id`가 다르면 추출 결과가 다릅니다.

| 옵션 | 설명 |
| --- | --- |
| `--desc` | 이름에 `Description`이 들어간 프레임, 주석, 컴포넌트 설명만 추출합니다 |
| `--keep-copy` | 추출하려고 만든 복제본을 지우지 않고 남깁니다 |

## 동작
1. Chrome에서 링크를 엽니다.
2. 파일 권한에 따라 추출할 파일이 정해집니다.
   - 편집 권한이 있으면: 열린 파일에서 바로 추출합니다.
   - 보기 권한만 있으면: `Duplicate to your drafts`로 개인 드래프트에 복제하고, 복제본에서 추출합니다. 복제는 파일 전체가 되지만 추출은 링크가 가리키는 범위만 합니다.
3. 추출 코드(`scripts/code.js`)를 브라우저에서 실행해 텍스트를 읽고 md로 저장합니다.
4. 복제본을 만들었다면 휴지통으로 옮깁니다. 휴지통에서 복구할 수 있습니다.

원본 소유자가 보기 권한 사용자의 복사를 막아 두었으면 복제할 수 없습니다.
피그마 댓글은 추출되지 않습니다.

## 피그마 앱에서 직접 추출 (선택)
편집 권한이 있는 파일이라면 같은 코드를 피그마 플러그인으로 실행할 수 있습니다.
피그마 데스크톱 앱에서 Plugins → Development → Import plugin from manifest… → `scripts/manifest.json`을 등록하고, 화면을 선택한 뒤 Spec Export를 실행합니다.
