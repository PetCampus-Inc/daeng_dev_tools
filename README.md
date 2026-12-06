# daeng_dev_tools

팀원이 만든 Claude Code 스킬을 모아 함께 쓰는 플러그인입니다.

## 설치
Claude Code에서 실행합니다.
```
/plugin marketplace add PetCampus-Inc/daeng_dev_tools
/plugin install knockdog@knockdog-dev-tools
```
업데이트는 `/plugin` → knockdog → Update로 받습니다.

## 스킬

| 명령 | 하는 일 |
| --- | --- |
| [`/knockdog:figma-to-md`](skills/figma-to-md) | 피그마 링크의 화면 텍스트와 디스크립션을 md로 추출 |
| [`/knockdog:plan`](skills/plan) | 피그마 디스크립션과 노션 PRD를 대조해 작업문서 초안 생성 |

사용법은 각 폴더의 README에 있습니다.

## 스킬 추가하기
1. `skills/<이름>/SKILL.md`에 스킬을 작성합니다. 명령은 `/knockdog:<이름>`이 됩니다.
2. 같은 폴더에 사용법을 적은 `README.md`를 둡니다. 스킬이 쓰는 코드는 `scripts/`에 넣습니다.
3. `.claude-plugin/plugin.json`의 `version`을 올리고 위 표에 한 줄 추가합니다.

공개 레포이므로 내부 API 주소, 실제 피그마·노션 링크, 키나 토큰은 올리지 않습니다.
