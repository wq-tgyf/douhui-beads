let img = kitten(),
  label = '花花橘猫',
  demo = true,
  side = 52,
  mode = 2,
  rot = 0,
  mirrored = false,
  custom = false,
  view = 1;
let W,
  H,
  cells,
  source,
  range,
  boards,
  part = -1,
  sel = -1,
  brush = 0,
  tool = '',
  checks = new Map(),
  zoom = 1,
  dx = 0,
  dy = 0,
  layout,
  materials;
let cropRect = null,
  preset = 1,
  patches = new Map(),
  excluded = new Set(),
  gridSource = false,
  baseGrid = null;
function region(x, y, w, h) {
  return { x, y, w, h };
}
function areaFor(p) {
  return p < 0 ? region(0, 0, W, H) : boards[p];
}
function sourceCrop() {
  let w = img.width,
    h = img.height,
    x = 0,
    y = 0;

  if (cropRect) {
    [x, y, w, h] = cropRect;
  }
  let ratio = Math.min(1, 2240 / Math.max(w, h));
  const a = Math.max(1, Math.round(w * ratio)),
    b = Math.max(1, Math.round(h * ratio));
  const s = rot % 2 ? canvas(b, a) : canvas(a, b),
    g = s.getContext('2d');
  g.translate(s.width / 2, s.height / 2);
  g.scale(mirrored ? -1 : 1, 1);
  g.rotate((rot * Math.PI) / 2);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, x, y, w, h, -a / 2, -b / 2, a, b);
  return s;
}

function generate() {
  source = sourceCrop();
  const grid = convertPicture(source, side, mode, preset, options(), excluded);
  W = grid.w;
  H = grid.h;
  cells = grid.values;
  for (let [index, value] of patches) cells[index] = value;
}
// Render candidate grids without mutating the open document or its undo history.
function convertPicture(source, side, mode, preset, settings, excluded) {
  const factor = side / Math.max(source.width, source.height);
  const W = Math.max(1, Math.round(source.width * factor)),
    H = Math.max(1, Math.round(source.height * factor));
  const m = mode === 2 ? 1 : 5,
    c = canvas(W * m, H * m),
    g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = mode !== 2;
  g.imageSmoothingQuality = 'high';
  if (!settings.alpha) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
  }

  const tune = ['brightness', 'contrast', 'saturate'].map((id) => id + '(' + settings[id] + '%)').join(' ');
  if (tune !== 'brightness(100%) contrast(100%) saturate(100%)') g.filter = tune;
  g.drawImage(source, 0, 0, c.width, c.height);
  let data = g.getImageData(0, 0, c.width, c.height).data,
    samples = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let r = 0,
        b = 0,
        k = 0,
        a = 0,
        hits = {},
        best = 0,
        pick = 0;
      for (let j = 0; j < m; j++)
        for (let i = 0; i < m; i++) {
          const p = ((y * m + j) * c.width + x * m + i) * 4,
            t = data[p + 3] / 255;
          r += data[p] * t;
          k += data[p + 1] * t;
          b += data[p + 2] * t;
          a += t;
          if (mode === 1 && t > 0.45) {
            let key = (data[p] >> 4) * 256 + (data[p + 1] >> 4) * 16 + (data[p + 2] >> 4);
            hits[key] = (hits[key] || 0) + 1;
            if (hits[key] > best) {
              pick = p;
              best = hits[key];
            }
          }
        }
      if (a < m * m * 0.45) {
        samples.push(null);
        continue;
      }
      if (mode === 1 && best) {
        r = data[pick];
        k = data[pick + 1];
        b = data[pick + 2];
      } else {
        r = Math.round(r / a);
        k = Math.round(k / a);
        b = Math.round(b / a);
      }
      samples.push({ v: lab(r, k, b), key: r * 65536 + k * 256 + b });
    }

  if (settings.removeBG) stripEdge(samples, W, settings.tolerance / 100);
  let cells = reduceColors(
    samples,
    settings.limit,
    ids.filter((id) => !excluded.has(id)),
  );
  if (settings.smooth) cells = smoothGrid(cells, W, preset === 0 ? 2 : 1);
  if (settings.clean) trim(cells, W);
  return { w: W, h: H, values: cells };
}
let boardSize = 52;
function plateName(index) {
  return index < 26 ? String.fromCharCode(65 + index) : 'A' + String.fromCharCode(65 + index - 26);
}
function setupBoards() {
  $('plateSize').value = String(boardSize);
  boards = [];
  $('board').replaceChildren(
    new Option('整图 · ' + Math.ceil(W / boardSize) * Math.ceil(H / boardSize) + ' 块', '-1'),
  );
  for (let y = 0; y < H; y += boardSize)
    for (let x = 0; x < W; x += boardSize) {
      $('board').add(
        new Option(
          '底板 ' +
            plateName(boards.length) +
            ' · ' +
            (y / boardSize + 1) +
            '行' +
            (x / boardSize + 1) +
            '列',
          boards.length,
        ),
      );
      boards.push(region(x, y, Math.min(boardSize, W - x), Math.min(boardSize, H - y)));
    }
  $('board').disabled = boards.length === 1;

  if (!boards[part] || boards.length === 1) part = -1;
  $('board').value = String(part);
  range = areaFor(part);
  $('dims').textContent = W + ' × ' + H + ' 格';
}
function visit(r, fn) {
  for (let j = 0; j < r.h; j++)
    for (let i = 0; i < r.w; i++) {
      let n = (j + r.y) * W + i + r.x;
      fn(cells[n], i, j, n);
    }
}
function count(r) {
  let map = new Map();
  visit(r, (id) => {
    if (id >= 0) map.set(id, (map.get(id) || 0) + 1);
  });
  return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
}
function updateRange() {
  range = areaFor(part);
  sel = -1;
  resetZoom();
  refresh();
}
function checked() {
  if (!checks.has(part)) checks.set(part, new Set());
  return checks.get(part);
}
function progress() {
  const n = materials.filter(([id]) => checked().has(id)).length;
  $('status').textContent = '已备齐 ' + n + ' / ' + materials.length + ' 色';
  $('progress').style.width = (100 * n) / (materials.length || 1) + '%';
}
function refresh() {
  materials = count(range);
  $('total').textContent = fmt(materials.reduce((a, b) => a + b[1], 0));
  $('colors').textContent = materials.length;
  const list = $('list'),
    pos = list.scrollTop;
  list.replaceChildren();
  for (let [id, n] of materials) {
    let c = palette[id],
      row = document.createElement('div');
    row.className = 'mat';
    row.innerHTML =
      '<button data-id="' +
      id +
      '" title="' +
      c.hex +
      '"><i class="swatch" style="background:' +
      c.hex +
      '"></i>' +
      c.code +
      '</button><span>' +
      fmt(n) +
      '</span><input type="checkbox" aria-label="备齐 ' +
      c.code +
      '">';
    let ck = row.lastChild;
    ck.checked = checked().has(id);
    ck.onchange = () => {
      ck.checked ? checked().add(id) : checked().delete(id);
      progress();
      saveDraft();
    };
    row.firstChild.onclick = () => {
      brush = id;
      sel = tool ? -1 : sel === id ? -1 : id;
      if (view === 0) view = 1;
      if (tool && !['paint', 'fill', 'box'].includes(tool)) tool = 'paint';
      if (tool) mobile('studio');
      sync();
    };

    const change = document.createElement('button');
    change.className = 'subbtn swap';
    change.title = '替换 ' + c.code;
    change.setAttribute('aria-label', change.title);
    change.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + icons.swap + '"/></svg>';
    change.onclick = () => chooseColor(id);
    row.append(change);
    list.append(row);
  }
  if (!materials.length) list.textContent = '当前区域没有拼豆';
  list.scrollTop = pos;
  progress();
  sync();
}
