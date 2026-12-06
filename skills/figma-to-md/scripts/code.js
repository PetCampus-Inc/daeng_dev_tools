// Spec Export: 선택한 섹션/프레임의 텍스트를 화면 단위 마크다운으로 내보낸다.
// 아무것도 선택하지 않으면 현재 페이지 전체를 내보낸다.
// 외부 네트워크를 쓰지 않으므로 Figma API/MCP 호출 한도와 무관하다.

var VERSION = '0.3.0';
var SCREEN_TYPES = ['FRAME', 'COMPONENT', 'COMPONENT_SET'];
var VECTOR_TYPES = ['VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'POLYGON', 'LINE'];
var ROW_TOLERANCE = 8;        // 같은 줄로 볼 y 좌표 차이(px)
var LABEL_MAX_LINES = 2;      // 이 이하의 짧은 텍스트만 가진 프레임은 "라벨"로 보고 가까운 화면에 붙인다
var LABEL_MAX_CHARS = 30;
var ATTACH_MAX_DIST = 400;    // 라벨/메모를 화면에 붙일 최대 거리(px)
var CHROME_TOP = 50;          // 모바일 화면 상단 상태바 영역(px)
var CHROME_BOTTOM = 100;      // 모바일 화면 하단 탭바 영역(px)
var MOBILE_MAX_WIDTH = 500;
var CHROME_MIN_SCREENS = 3;   // 이 수 이상의 화면에서 반복되면 공통 요소로 뺀다
var INCLUDE_CSS = false;
var DESC_ONLY = false;
var DESC_PATTERN = /description|디스크립션/i;

// ---------- 공통 유틸 ----------

function rectOf(node) {
  var b = node.absoluteBoundingBox;
  return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : { x: 0, y: 0, w: 0, h: 0 };
}

function byRect(a, b) {
  var rowA = Math.round(a.rect.y / ROW_TOLERANCE);
  var rowB = Math.round(b.rect.y / ROW_TOLERANCE);
  if (rowA !== rowB) return rowA - rowB;
  return a.rect.x - b.rect.x;
}

function byPosition(a, b) {
  return byRect({ rect: rectOf(a) }, { rect: rectOf(b) });
}

function rectDist(a, b) {
  var dx = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  var dy = Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.sqrt(dx * dx + dy * dy);
}

function isHidden(node, root) {
  var cur = node;
  while (cur && cur !== root) {
    if (cur.visible === false) return true;
    cur = cur.parent;
  }
  return false;
}

function oneLine(text) {
  return text.replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); })
    .filter(function (l) { return l.length > 0; }).join(' / ');
}

function safeComment(text) {
  return text.replace(/\*\//g, '* /');
}

function heading(level, text) {
  return new Array(Math.min(level, 6) + 1).join('#') + ' ' + text;
}

function pad(n) { return n < 10 ? '0' + n : String(n); }

function stamp(d) {
  return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
}

function inDescription(node, root) {
  var cur = node;
  while (cur) {
    if (cur.type !== 'TEXT' && DESC_PATTERN.test(cur.name)) return true;
    if (cur === root) return false;
    cur = cur.parent;
  }
  return false;
}

function errText(e) { return String(e && e.message ? e.message : e); }

// ---------- 수집 ----------

function annotationLines(node) {
  var out = [];
  try {
    var anns = node.annotations || [];
    for (var i = 0; i < anns.length; i++) {
      var label = anns[i].label || anns[i].labelMarkdown;
      if (label) out.push(label);
    }
  } catch (e) { /* 주석 기능을 못 쓰는 플랜이면 무시 */ }
  return out;
}

async function mainComponentOf(node) {
  try { return await node.getMainComponentAsync(); } catch (e) { return null; }
}

function componentName(main) {
  return main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent.name + ' / ' + main.name : main.name;
}

// 인스펙터의 CSS 복사(copy all layout)와 같은 값을 계층 순서대로 적는다. 들여쓰기 = 레이어 깊이.
async function cssTree(node, depth, out) {
  var indent = new Array(depth + 1).join('  ');
  var label = node.name + ' (' + node.type + ') ' + node.id;
  if (node.type === 'TEXT') label += ' "' + oneLine(node.characters).slice(0, 80) + '"';
  if (node.type === 'INSTANCE') {
    var main = await mainComponentOf(node);
    if (main) label += ' [컴포넌트: ' + componentName(main) + ']';
  }
  if (node.visible === false) label += ' (숨김)';
  var isVector = VECTOR_TYPES.indexOf(node.type) >= 0;
  if (isVector) label += ' - 벡터: 아이콘이면 SVG로 따로 내보내기';
  out.push(indent + '/* ' + safeComment(label) + ' */');

  if (isVector) return;
  try {
    var css = await node.getCSSAsync();
    var keys = Object.keys(css);
    for (var i = 0; i < keys.length; i++) out.push(indent + keys[i] + ': ' + css[keys[i]] + ';');
  } catch (e) {
    out.push(indent + '/* CSS 읽기 실패: ' + safeComment(errText(e)) + ' */');
  }
  if ('children' in node) {
    for (var j = 0; j < node.children.length; j++) await cssTree(node.children[j], depth + 1, out);
  }
}

// 화면(프레임) 하나 안의 텍스트, 주석, 컴포넌트 설명을 모은다.
async function buildScreen(screen) {
  var sRect = rectOf(screen);
  var mobile = sRect.w > 0 && sRect.w <= MOBILE_MAX_WIDTH;
  var texts = [];
  var notes = [];
  var descs = {};

  var all = [screen];
  if ('findAll' in screen) all = all.concat(screen.findAll(function () { return true; }));

  for (var i = 0; i < all.length; i++) {
    var node = all[i];
    if (node.type === 'TEXT' && node.characters.trim().length > 0 && (!DESC_ONLY || inDescription(node, screen))) texts.push(node);

    var anns = annotationLines(node);
    for (var j = 0; j < anns.length; j++) notes.push('[' + node.name + '] ' + oneLine(anns[j]));

    if (node.type === 'INSTANCE') {
      var main = await mainComponentOf(node);
      if (main) {
        var desc = main.description;
        if (!desc && main.parent && main.parent.type === 'COMPONENT_SET') desc = main.parent.description;
        if (desc && desc.trim()) descs[main.parent && main.parent.type === 'COMPONENT_SET' ? main.parent.name : main.name] = oneLine(desc);
      }
    }
    if ((node.type === 'COMPONENT' || node.type === 'COMPONENT_SET') && node.description && node.description.trim()) {
      descs[node.name] = oneLine(node.description);
    }
  }

  texts.sort(byPosition);
  var items = [];
  for (var k = 0; k < texts.length; k++) {
    var t = texts[k];
    var tRect = rectOf(t);
    var top = tRect.y - sRect.y;
    var bottom = (sRect.y + sRect.h) - (tRect.y + tRect.h);
    items.push({
      text: oneLine(t.characters) + (isHidden(t, screen) ? ' _(숨김)_' : ''),
      chrome: mobile && (top < CHROME_TOP || bottom < CHROME_BOTTOM)
    });
  }

  var css = null;
  if (INCLUDE_CSS) {
    css = [];
    await cssTree(screen, 0, css);
  }

  return {
    kind: 'screen', name: screen.name, id: screen.id, rect: sRect,
    items: items, notes: notes, descs: descs, css: css, labels: [], memos: []
  };
}

function memoItems(node) {
  var nodes = node.type === 'TEXT' ? [node] : ('findAll' in node ? node.findAll(function (n) { return n.type === 'TEXT'; }) : []);
  var out = [];
  for (var i = 0; i < nodes.length; i++) {
    if (DESC_ONLY && !inDescription(nodes[i], null)) continue;
    if (nodes[i].characters.trim()) out.push({ text: oneLine(nodes[i].characters), rect: rectOf(nodes[i]) });
  }
  return out;
}

async function buildNode(node) {
  if (node.type === 'SECTION') return await buildContainer(node);
  if (SCREEN_TYPES.indexOf(node.type) >= 0) return await buildScreen(node);
  return null; // 텍스트, 그룹, 도형 등은 메모로 처리
}

async function buildContainer(container) {
  var result = { kind: 'section', name: container.name, id: container.id, rect: rectOf(container), children: [], memos: [] };
  var children = ('children' in container) ? container.children.slice() : [];
  for (var i = 0; i < children.length; i++) {
    var built = await buildNode(children[i]);
    if (built) result.children.push(built);
    else result.memos = result.memos.concat(memoItems(children[i]));
  }
  result.children.sort(byRect);
  return result;
}

// ---------- 정리 ----------

function isLabel(s) {
  if (s.kind !== 'screen' || s.items.length === 0 || s.items.length > LABEL_MAX_LINES) return false;
  if (s.notes.length > 0 || Object.keys(s.descs).length > 0) return false;
  for (var i = 0; i < s.items.length; i++) if (s.items[i].text.length > LABEL_MAX_CHARS) return false;
  return true;
}

function nearestScreen(rect, screens) {
  var best = null;
  var bestDist = Infinity;
  for (var i = 0; i < screens.length; i++) {
    var d = rectDist(rect, screens[i].rect);
    if (screens[i].rect.y + screens[i].rect.h < rect.y) d += 200; // 라벨은 보통 화면 위/옆에 있으므로 위쪽 화면은 덜 선호
    if (d < bestDist) { bestDist = d; best = screens[i]; }
  }
  return bestDist <= ATTACH_MAX_DIST ? best : null;
}

// 섹션 안의 라벨 프레임("재원 중", "1" 등)과 캔버스 메모를 가장 가까운 화면에 붙인다.
function attachLabels(section) {
  var real = section.children.filter(function (c) { return c.kind === 'screen' && !isLabel(c); });
  var kept = [];
  for (var i = 0; i < section.children.length; i++) {
    var c = section.children[i];
    if (c.kind === 'section') { attachLabels(c); kept.push(c); continue; }
    if (isLabel(c)) {
      var target = nearestScreen(c.rect, real);
      if (target) { target.labels.push(c.items.map(function (it) { return it.text; }).join(' / ')); continue; }
    }
    kept.push(c);
  }
  section.children = kept;

  var leftMemos = [];
  for (var j = 0; j < section.memos.length; j++) {
    var m = section.memos[j];
    var t = nearestScreen(m.rect, real);
    if (t) t.memos.push(m.text); else leftMemos.push(m);
  }
  section.memos = leftMemos;
}

function eachScreen(node, fn) {
  if (node.kind === 'screen') { fn(node); return; }
  for (var i = 0; i < node.children.length; i++) eachScreen(node.children[i], fn);
}

// 모바일 화면의 상태바/하단 탭처럼 여러 화면에서 같은 자리에 반복되는 텍스트를 공통 요소로 뺀다.
function extractChrome(root) {
  var counts = {};
  eachScreen(root, function (s) {
    var seen = {};
    for (var i = 0; i < s.items.length; i++) {
      var it = s.items[i];
      if (it.chrome && !seen[it.text]) { seen[it.text] = true; counts[it.text] = (counts[it.text] || 0) + 1; }
    }
  });
  var common = Object.keys(counts).filter(function (k) { return counts[k] >= CHROME_MIN_SCREENS; });
  if (common.length === 0) return [];
  var set = {};
  for (var c = 0; c < common.length; c++) set[common[c]] = true;
  eachScreen(root, function (s) {
    s.items = s.items.filter(function (it) { return !(it.chrome && set[it.text]); });
  });
  return common;
}

// ---------- 출력 ----------

function hasDescContent(s) {
  return s.items.length > 0 || s.notes.length > 0 || Object.keys(s.descs).length > 0;
}

function collectDescs(root) {
  var all = {};
  eachScreen(root, function (s) {
    Object.keys(s.descs).forEach(function (k) { all[k] = s.descs[k]; });
    s.descs = {};
  });
  return all;
}

function pruneForDesc(section) {
  section.children = section.children.filter(function (c) {
    if (c.kind === 'section') { pruneForDesc(c); return c.children.length > 0 || c.memos.length > 0; }
    c.labels = [];
    c.memos = [];
    return hasDescContent(c);
  });
}

function renderScreen(s, level, out) {
  out.push('', heading(level, s.name + ' `' + s.id + '`'));
  if (s.labels.length > 0) out.push('> 라벨: ' + s.labels.join(' / '));
  if (s.memos.length > 0) out.push('> 메모: ' + s.memos.join(' / '));
  if (s.items.length === 0 && !DESC_ONLY) out.push('- (텍스트 없음)');
  for (var i = 0; i < s.items.length; i++) out.push('- ' + s.items[i].text);
  if (s.notes.length > 0) {
    out.push('', '**주석**');
    for (var j = 0; j < s.notes.length; j++) out.push('- ' + s.notes[j]);
  }
  var names = Object.keys(s.descs);
  if (names.length > 0) {
    out.push('', '**컴포넌트 설명**');
    for (var k = 0; k < names.length; k++) out.push('- ' + names[k] + ': ' + s.descs[names[k]]);
  }
  if (s.css) {
    out.push('', '**레이아웃 CSS** (들여쓰기 = 레이어 계층)', '```css');
    out.push.apply(out, s.css);
    out.push('```');
  }
}

function renderChildren(section, level, out) {
  for (var i = 0; i < section.children.length; i++) {
    var c = section.children[i];
    if (c.kind === 'section') {
      out.push('', heading(level, c.name + ' `' + c.id + '`'));
      renderChildren(c, level + 1, out);
    } else {
      renderScreen(c, level, out);
    }
  }
  if (section.memos.length > 0) {
    out.push('', heading(level, '캔버스 메모 (가까운 화면을 찾지 못한 텍스트)'));
    for (var j = 0; j < section.memos.length; j++) out.push('- ' + section.memos[j].text);
  }
}

async function run(opts) {
  INCLUDE_CSS = !!(opts && opts.includeCss);
  DESC_ONLY = !!(opts && opts.descOnly);
  var page = figma.currentPage;
  var selection = page.selection.slice();

  // 선택 전체를 하나의 가상 섹션으로 묶어 같은 규칙으로 정리한다.
  var root = { kind: 'section', name: '', id: '', rect: { x: 0, y: 0, w: 0, h: 0 }, children: [], memos: [] };
  if (selection.length === 0) {
    root = await buildContainer(page);
  } else {
    for (var i = 0; i < selection.length; i++) {
      var built = await buildNode(selection[i]);
      if (built) root.children.push(built);
      else root.memos = root.memos.concat(memoItems(selection[i]));
    }
    root.children.sort(byRect);
  }

  var chrome = [];
  var sharedDescs = {};
  if (DESC_ONLY) {
    sharedDescs = collectDescs(root);
    pruneForDesc(root);
  } else {
    attachLabels(root);
    chrome = extractChrome(root);
  }

  var out = [];
  out.push('# ' + figma.root.name + ' / ' + page.name);
  out.push('');
  out.push('- 도구: Spec Export ' + VERSION + (INCLUDE_CSS ? ' (레이아웃 CSS 포함)' : '') + (DESC_ONLY ? ' (디스크립션만)' : ''));
  out.push('- 내보낸 시각: ' + new Date().toISOString());
  out.push('- 범위: ' + (selection.length > 0
    ? selection.map(function (n) { return n.name + ' `' + n.id + '`'; }).join(', ')
    : '페이지 전체'));
  out.push('- 읽는 법: 화면 안 텍스트는 위→아래, 왼→오른쪽 순서. `(숨김)`은 숨겨진 레이어(다른 상태일 가능성). '
    + '`라벨`·`메모`는 화면 근처에 놓인 프레임/텍스트를 위치로 추정해 붙인 것.');
  if (chrome.length > 0) {
    out.push('', '## 공통 요소 (상태바·하단 탭 등, 각 화면에서는 생략)');
    for (var c = 0; c < chrome.length; c++) out.push('- ' + chrome[c]);
  }
  renderChildren(root, 2, out);
  var descNames = Object.keys(sharedDescs);
  if (descNames.length > 0) {
    out.push('', '## 컴포넌트 설명');
    for (var d = 0; d < descNames.length; d++) out.push('- ' + descNames[d] + ': ' + sharedDescs[descNames[d]]);
  }

  var base = selection.length === 1 ? selection[0].name : page.name;
  var fileName = 'figma-' + base.replace(/[\\/:*?"<>|\s]+/g, '_') + (DESC_ONLY ? '-desc' : '') + '-' + stamp(new Date()) + '.md';
  figma.ui.postMessage({ type: 'result', markdown: out.join('\n') + '\n', fileName: fileName });
}

function runSafely(opts) {
  run(opts).catch(function (e) {
    figma.ui.postMessage({ type: 'error', message: errText(e) });
  });
}

figma.showUI(__html__, { width: 560, height: 520 });
figma.ui.onmessage = function (msg) {
  if (msg.type === 'refresh') runSafely({ includeCss: msg.includeCss, descOnly: msg.descOnly });
  if (msg.type === 'close') figma.closePlugin();
  if (msg.type === 'notify') figma.notify(msg.text);
};
runSafely({ includeCss: false, descOnly: false });
