#!/usr/bin/env python3
import argparse
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
CODE = HERE.parent / "code.js"
TEMPLATE = HERE / "runner.template.js"


def main():
    parser = argparse.ArgumentParser(description="Spec Export code.js를 브라우저 콘솔에서 실행할 스크립트로 감싼다")
    parser.add_argument("--node", default="", help="노드 ID (예: 12:34 또는 12-34). 없으면 현재 페이지 전체")
    parser.add_argument("--css", action="store_true", help="레이아웃 CSS 포함")
    parser.add_argument("--desc", action="store_true", help="Description 프레임·주석·컴포넌트 설명만")
    parser.add_argument("--out", help="스크립트를 저장할 경로. 없으면 표준 출력")
    args = parser.parse_args()

    node = args.node.replace("-", ":")
    code = CODE.read_text(encoding="utf-8")
    auto_run = "runSafely({ includeCss: false, descOnly: false });"
    if code.count(auto_run) != 1:
        raise SystemExit("code.js 마지막 자동 실행 줄을 찾지 못했습니다")
    code = code.replace(auto_run, f"runSafely({{ includeCss: {str(args.css).lower()}, descOnly: {str(args.desc).lower()} }});")
    script = (
        TEMPLATE.read_text(encoding="utf-8")
        .replace("__NODE_ID__", json.dumps(node))
        .replace("/*__CODE_JS__*/", code)
    )
    if args.out:
        Path(args.out).write_text(script, encoding="utf-8")
        print(args.out)
    else:
        print(script)


if __name__ == "__main__":
    main()
