await (async () => {
  const main = async (realFigma) => {
  if (!realFigma) return { ok: false, reason: "NO_FIGMA_API", message: "편집 권한이 없는 파일이거나 아직 로딩 중입니다." };
  const nodeId = __NODE_ID__;
  const path = [];

  if (nodeId) {
    const target = await realFigma.getNodeByIdAsync(nodeId);
    if (!target) return { ok: false, reason: "NODE_NOT_FOUND", message: "노드를 찾지 못했습니다: " + nodeId };
    let page = target;
    while (page && page.type !== "PAGE") {
      path.push(page.name);
      page = page.parent;
    }
    if (page && page !== realFigma.currentPage) await realFigma.setCurrentPageAsync(page);
    realFigma.currentPage.selection = target.type === "PAGE" ? [] : [target];
  } else {
    realFigma.currentPage.selection = [];
  }

  let settle;
  const done = new Promise((resolve) => { settle = resolve; });
  const ui = {
    postMessage(msg) {
      if (msg.type === "result") settle({ ok: true, markdown: msg.markdown, fileName: msg.fileName });
      if (msg.type === "error") settle({ ok: false, reason: "EXTRACT_ERROR", message: msg.message });
    },
    onmessage: null,
  };
  const figma = new Proxy({}, {
    get(_, key) {
      if (key === "showUI" || key === "notify" || key === "closePlugin") return () => {};
      if (key === "ui") return ui;
      const value = realFigma[key];
      return typeof value === "function" ? value.bind(realFigma) : value;
    },
  });
  const __html__ = "";

  (function (figma, __html__) {
    /*__CODE_JS__*/
  })(figma, __html__);

  const result = await done;
  if (!result.ok) return result;
  result.markdown = result.markdown.replace(/^# (.*?) \(Copy\)/, "# $1");

  const blob = new Blob([result.markdown], { type: "text/markdown;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = result.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return { ok: true, fileName: result.fileName, lines: result.markdown.split("\n").length, path };
  };
  const source = main.toString();
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 0x01000193) >>> 0;
  if (source.length !== __EXPECTED_LENGTH__ || hash !== __EXPECTED_HASH__) {
    return { ok: false, reason: "SCRIPT_MODIFIED", message: "build.py가 만든 스크립트와 다릅니다. 다시 만들어 수정 없이 보내세요." };
  }
  return await main(window.figma);
})();
