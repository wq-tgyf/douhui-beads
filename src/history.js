// In-memory undo keeps references to the input, but persisted drafts contain only grids.
const past = [],
  future = [],
  tunes = ['brightness', 'contrast', 'saturate'];
const flags = ['alpha', 'clean', 'smooth', 'removeBG'],
  numbers = ['limit', 'tolerance', ...tunes];
const options = () =>
  Object.fromEntries([...flags.map((k) => [k, $(k).checked]), ...numbers.map((k) => [k, +$(k).value])]);
function applyOptions(o) {
  for (let k of flags) $(k).checked = o[k];
  for (let k of numbers) $(k).value = o[k];
  setLimit(o.limit);
  $('tolText').textContent = o.tolerance + '%';
}
function snapshot() {
  return {
    W,
    H,
    side,
    mode,
    preset,
    rot,
    mirrored,
    custom,
    cropRect: cropRect?.slice() || null,
    part,
    boardSize,
    placed: [...placed],
    duration: guideTime(),
    cursor: guideIndex,
    opts: options(),
    cells: cells.slice(),
    patches: [...patches],
    excluded: [...excluded],
    checks: [...checks].map(([p, s]) => [p, [...s]]),
    view,
    brush,
  };
}
let committed;
function remember() {
  if (!cells) return;
  committed = snapshot();
  saveDraft();
}
function prior() {
  // A slider may have already changed its input in the DOM. Use committed options.
  return {
    ...committed,
    part,
    view,
    brush,
    boardSize,
    placed: [...placed],
    duration: guideTime(),
    cursor: guideIndex,
    checks: [...checks].map(([p, s]) => [p, [...s]]),
  };
}
function updateHelp() {
  $('name').textContent = demo ? '示例 · ' + label : label + ' · ' + img.width + ' × ' + img.height;
  $('thumb').src = img instanceof HTMLCanvasElement ? img.toDataURL() : img.src;
  $('hintTitle').textContent = gridSource ? '已载入作品网格' : demo ? '试试自己的照片' : '本地编辑';
  $('hint').textContent = gridSource
    ? '继续修图会保留格子。重新生成时以已保存的网格为底稿。'
    : '用鼠标拖入图片或直接粘贴。打开「作品」可以导出可编辑的图纸。';
  $('viewSource').title = gridSource ? '保存时的网格底稿' : '原图';
}
function restore(s) {
  ({ W, H, side, mode, preset, rot, mirrored, custom, cropRect, part, view, brush } = s);
  cells = s.cells.slice();
  boardSize = s.boardSize ?? 52;
  placed = new Set(s.placed || []);
  elapsed = s.duration || 0;
  guideIndex = s.cursor ?? -1;
  checks = new Map(s.checks.map(([p, a]) => [p, new Set(a)]));
  patches = new Map(s.patches);
  excluded = new Set(s.excluded);
  applyOptions(s.opts);
  $('len').value = side;
  sel = -1;
  tool = '';
  source = sourceCrop();
  setupBoards();
  resetZoom();
  refresh();
  remember();
}
function navigate(back) {
  let a = back ? past : future,
    b = back ? future : past;
  if (!a.length || stroke) return;
  b.push(prior());
  restore(a.pop());
}
function reconcile(before) {
  for (const [p, ready] of checks) {
    const old = before.regions[p] || null,
      updated = areaFor(p);
    if (!old || !updated) {
      ready.clear();
      continue;
    }
    const orig = tally(before.s.cells, before.s.W, old),
      next = tally(cells, W, updated);
    for (let id of ready) if (!next.has(id) || next.get(id) > (orig.get(id) || 0)) ready.delete(id);
  }
}
function startChange() {
  return { s: prior(), regions: { '-1': areaFor(-1), ...boards } };
}
function commit(before, resize = false, transformed = false) {
  if (!transformed)
    for (const k of placed) if (cells[k] !== before.s.cells[k] || !(cells[k] >= 0)) placed.delete(k);
  past.push(before.s);
  if (past.length > 80) past.shift();
  future.length = 0;
  if (resize) {
    setupBoards();
    resetZoom();
  }
  sel = -1;
  reconcile(before);
  if (excluded.has(brush)) brush = cells.find((i) => i >= 0) ?? ids.find((i) => !excluded.has(i));
  refresh();
  remember();
}
function rebuild(change = () => {}, resetPixels = false) {
  if (!committed || stroke) return;
  const before = startChange();
  change();
  if (resetPixels) {
    resetProgress();
    patches.clear();
    part = -1;
  }
  generate();
  commit(before, true);
  if (resetPixels && before.s.patches.length) say('已按新网格生成，可撤销回到原来的修改');
}
function geometric(rotate) {
  if (!committed || stroke) return;
  const before = startChange();
  cells = transformGrid(cells, W, rotate);
  const oldW = W,
    oldH = H;
  const transfer = (k) =>
    rotate ? (k % oldW) * oldH + oldH - 1 - Math.floor(k / oldW) : k - (k % oldW) + oldW - 1 - (k % oldW);
  placed = new Set([...placed].map(transfer));
  if (guideIndex >= 0) guideIndex = transfer(guideIndex);
  patches = new Map(
    [...patches].map(([k, id]) => {
      const x = k % oldW,
        y = Math.floor(k / oldW);
      return [rotate ? x * oldH + oldH - y - 1 : y * oldW + oldW - x - 1, id];
    }),
  );
  if (rotate) {
    [W, H] = [H, W];
    rot = (rot + (mirrored ? 3 : 1)) % 4;
  } else mirrored = !mirrored;
  source = sourceCrop();
  commit(before, true, true);
}
function defaults() {
  mode =
    demo || gridSource
      ? 2
      : img instanceof HTMLCanvasElement || img.src.startsWith('data:image/png')
        ? 1
        : 0;
  side = gridSource ? Math.max(img.width, img.height) : 52;
  preset = 1;
  view = 1;
  rot = 0;
  custom = ![52, 104, 156].includes(side);
  mirrored = false;
  cropRect = null;
  patches.clear();
  excluded.clear();
  tool = '';
  sel = -1;
  part = -1;
  $('len').value = 64;
  applyOptions({
    alpha: true,
    clean: true,
    smooth: !demo && mode !== 2,
    removeBG: false,
    limit: demo ? 16 : mode ? 18 : 24,
    tolerance: 8,
    brightness: 100,
    contrast: 100,
    saturate: 100,
  });
}
function newPicture() {
  resetProgress();
  past.length = future.length = 0;
  checks.clear();
  defaults();
  generate();
  setupBoards();
  updateHelp();
  brush = cells.find((i) => i >= 0) ?? 0;
  resetZoom();
  refresh();
  remember();
}
function toolHint() {
  return (
    {
      paint: '画笔 ' + palette[brush].code,
      fill: '填充相连区域',
      dropper: '点格子吸取颜色',
      box: '框选填色 ' + palette[brush].code,
      erase: '橡皮擦',
    }[tool] || ''
  );
}
