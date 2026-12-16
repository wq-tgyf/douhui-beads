// Pointer gestures form a single undo entry, even when a stroke covers many cells.
let stroke = null,
  space = false,
  pinch = 1,
  moved = false,
  start,
  drawFrame;
const pointers = new Map(),
  v = $('view');
const span = () => {
  const [a, b] = pointers.values();
  return Math.hypot(a.x - b.x, a.y - b.y) || 1;
};
function pickTool(t) {
  if (stroke) return;
  tool = t;
  sel = -1;
  if (tool && view === 0) view = 1;
  sync();
}
function cellAt(p, clip = false) {
  let x = Math.floor((p.x - layout.x) / layout.s),
    y = Math.floor((p.y - layout.y) / layout.s);
  if (!clip && (x < 0 || x >= range.w || y < 0 || y >= range.h)) return null;
  x = range.x + clamp(x, 0, range.w - 1);
  y = range.y + clamp(y, 0, range.h - 1);
  return { x, y, k: y * W + x };
}
function inspect(pos) {
  const at = cellAt(pos);
  if (!at) {
    sel = -1;
    sync();
    return;
  }
  const { x, y, k } = at,
    id = cells[k];
  if (id !== -1) brush = id;
  sel = sel === id ? -1 : id;
  sync();
  $('tip').textContent =
    '第 ' + (y + 1) + ' 行 · 第 ' + (x + 1) + ' 列 · ' + (id < 0 ? '留空' : palette[id].code);
  if (sel >= 0) document.querySelector('.mat button.on')?.scrollIntoView({ block: 'nearest' });
}
function paintOne(i, value) {
  if (cells[i] === value) return;
  stroke.changed = true;
  cells[i] = value;
  patches.set(i, value);
}
function stamp(x, y) {
  const radius = (+$('size').value - 1) / 2;
  for (let j = y - radius; j <= y + radius; j++)
    for (let i = x - radius; i <= x + radius; i++) {
      if (i >= range.x && j >= range.y && i < range.x + range.w && j < range.y + range.h)
        paintOne(j * W + i, tool === 'erase' ? -1 : brush);
    }
}
function dragStroke(pos) {
  const pt = cellAt(pos, true),
    { last, origin } = stroke;
  if (tool === 'paint' || tool === 'erase') {
    let dx = pt.x - last.x,
      dy = pt.y - last.y,
      n = Math.max(1, Math.abs(dx), Math.abs(dy));
    for (let a = 1; a <= n; a++)
      stamp(last.x + Math.round((dx * a) / n), last.y + Math.round((dy * a) / n));
  }
  stroke.last = pt;
  cancelAnimationFrame(drawFrame);
  drawFrame = requestAnimationFrame(() => {
    if (!stroke) return;
    draw();
    if (tool === 'box') {
      const g = v.getContext('2d'),
        { x, y, s } = layout;
      g.strokeStyle = '#e65434';
      g.lineWidth = 2;
      g.setLineDash([5, 3]);
      g.strokeRect(
        x + (Math.min(pt.x, origin.x) - range.x) * s,
        y + (Math.min(pt.y, origin.y) - range.y) * s,
        (1 + Math.abs(pt.x - origin.x)) * s,
        (1 + Math.abs(pt.y - origin.y)) * s,
      );
    }
  });
}
function cancelStroke() {
  if (!stroke) return;
  cells = stroke.before.s.cells.slice();
  patches = new Map(stroke.before.s.patches);
  stroke = null;
  cancelAnimationFrame(drawFrame);
  draw();
}
function finishStroke(pos) {
  const { origin, before } = stroke,
    pt = cellAt(pos, true);
  if (tool === 'fill') {
    const target = cells[origin.k];
    if (target !== brush) {
      const accept = (i) =>
        cells[i] === target &&
        i % W >= range.x &&
        i % W < range.x + range.w &&
        Math.floor(i / W) >= range.y &&
        Math.floor(i / W) < range.y + range.h;
      for (let k of flood(cells, W, origin.k, accept)) paintOne(k, brush);
    }
  } else if (tool === 'box') {
    for (let y = Math.min(origin.y, pt.y); y <= Math.max(origin.y, pt.y); y++)
      for (let x = Math.min(origin.x, pt.x); x <= Math.max(origin.x, pt.x); x++) paintOne(y * W + x, brush);
  } else dragStroke(pos);
  let changed = stroke.changed;
  stroke = null;
  cancelAnimationFrame(drawFrame);
  if (changed) commit(before);
  else draw();
}
v.onpointerdown = (e) => {
  if (e.button !== 0) return;
  v.setPointerCapture(e.pointerId);
  start = { x: e.offsetX, y: e.offsetY };
  pointers.set(e.pointerId, start);
  moved = pointers.size > 1;
  if (moved) {
    cancelStroke();
    pinch = span();
    return;
  }
  const pt = cellAt(start);
  if (!space && tool && tool !== 'dropper' && pt) {
    stroke = { origin: pt, last: pt, changed: false, before: startChange() };
    dragStroke(start);
  }
};
v.onpointermove = (e) => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId),
    x = e.offsetX,
    y = e.offsetY;
  pointers.set(e.pointerId, { x, y });
  if (pointers.size > 1) {
    const d = span(),
      [a, b] = pointers.values();
    zoomAt(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
    pinch = d;
    return;
  }
  if (stroke) {
    dragStroke({ x, y });
    return;
  }
  if (!moved && Math.hypot(x - start.x, y - start.y) < 4) return;
  moved = true;
  dx += x - prev.x;
  dy += y - prev.y;
  draw();
};
v.onpointerup = (e) => {
  if (!pointers.delete(e.pointerId)) return;
  const pos = { x: e.offsetX, y: e.offsetY };
  if (stroke) finishStroke(pos);
  else if (!moved && !space) {
    if (tool === 'dropper') {
      let pt = cellAt(pos),
        id = pt ? cells[pt.k] : -1;
      if (id < 0) return say('请在有拼豆的格子上取色');
      brush = id;
      pickTool('paint');
      say('已取色 ' + palette[id].code);
    } else if (!tool) inspect(pos);
  }
};
v.onpointercancel = v.onlostpointercapture = (e) => {
  if (pointers.delete(e.pointerId)) cancelStroke();
};
v.onwheel = (e) => {
  e.preventDefault();
  if (!stroke) zoomAt(e.deltaY < 0 ? 1.16 : 1 / 1.16, e.offsetX, e.offsetY);
};
for (const t of ['paint', 'erase', 'fill', 'box', 'dropper', 'move'])
  $(t).onclick = () => pickTool(t === 'move' || tool === t ? '' : t);
$('undo').onclick = () => navigate(true);
$('redo').onclick = () => navigate(false);
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.target.matches('input,select,textarea')) return;
  let k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (k === 's') {
      e.preventDefault();
      downloadProject();
    }
    if (k === 'z' || k === 'y') {
      e.preventDefault();
      navigate(k === 'z' && !e.shiftKey);
    }
    return;
  }
  if (k === 'escape') {
    cancelStroke();
    menu(false);
    pickTool('');
  }
  if (k === ' ' && e.target === document.body) {
    e.preventDefault();
    space = true;
  }
  const shortcuts = { v: '', b: 'paint', g: 'fill', i: 'dropper', e: 'erase', r: 'box' };
  if (Object.hasOwn(shortcuts, k) && !e.altKey) pickTool(shortcuts[k]);
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') space = false;
});
window.addEventListener('blur', () => {
  space = false;
  cancelStroke();
});
