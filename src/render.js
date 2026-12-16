const tiles = new Map();
function bead(id) {
  if (tiles.has(id)) return tiles.get(id);
  const t = canvas(64, 64),
    g = t.getContext('2d');
  const disk = (x, y, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  disk(32, 33, 31, '#25180748');
  disk(32, 32, 31.6, palette[id].hex);
  const a = g.createLinearGradient(22, 1, 40, 63);
  a.addColorStop(0, '#fff7');
  a.addColorStop(0.26, '#fff1');
  a.addColorStop(0.68, '#0000');
  a.addColorStop(1, '#150a0155');
  disk(32, 32, 30, a);
  disk(32, 33, 12, '#fff5');
  disk(32, 32, 12, palette[id].hex);
  disk(32, 32, 12, '#1a0c0788');
  disk(32, 33, 7, '#12070040');
  tiles.set(id, t);
  return t;
}
function paint(g, r, size, style, highlight = -1, axes = false) {
  const w = r.w * size,
    h = r.h * size;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  if (style === 0) {
    g.imageSmoothingEnabled = !demo;
    g.drawImage(
      source,
      (r.x * source.width) / W,
      (r.y * source.height) / H,
      (r.w * source.width) / W,
      (r.h * source.height) / H,
      0,
      0,
      w,
      h,
    );
    return;
  }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'medium';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold ' + size * 0.44 + 'px Arial';
  visit(r, (id, i, j) => {
    let x = i * size,
      y = j * size;
    if (id < 0) {
      if (!axes && (i + j) % 2 === 0) {
        g.fillStyle = '#f6f6f6';
        g.fillRect(x, y, size + 0.1, size + 0.1);
      }
      return;
    }
    if (highlight !== -1 && id !== highlight) g.globalAlpha = 0.14;
    if (style === 1 && size >= 4) g.drawImage(bead(id), x, y, size, size);
    else {
      const col = palette[id];
      g.fillStyle = col.hex;
      g.fillRect(x, y, size + 0.15, size + 0.15);
      if (style === 2 && size >= 17) {
        g.fillStyle = col.ink;
        g.fillText(col.code, x + size / 2, y + size * 0.54);
      }
    }
    g.globalAlpha = 1;
  });
  if (style === 2) {
    for (let axis = 0; axis < 2; axis++)
      for (let i = 0; i <= (axis ? r.h : r.w); i++) {
        const k = i + (axis ? r.y : r.x),
          heavy = k % boardSize === 0,
          mid = k % 5 === 0;
        g.strokeStyle = heavy ? '#e55231' : mid ? '#20253380' : '#20253333';
        g.lineWidth = heavy ? Math.max(1.5, size * 0.05) : mid ? 1.1 : 0.5;
        g.beginPath();
        let a = i * size;
        if (axis) {
          g.moveTo(0, a);
          g.lineTo(w, a);
        } else {
          g.moveTo(a, 0);
          g.lineTo(a, h);
        }
        g.stroke();
        if (axes && i < (axis ? r.h : r.w)) {
          g.fillStyle = '#525663';
          g.font = 'bold ' + size * 0.39 + 'px Arial';
          if (axis) {
            g.fillText(k + 1, -size * 0.92, a + size * 0.5);
            g.fillText(k + 1, w + size * 0.92, a + size * 0.5);
          } else {
            g.fillText(k + 1, a + size * 0.5, -size * 0.78);
            g.fillText(k + 1, a + size * 0.5, h + size * 0.78);
          }
        }
      }
  }
}
function draw() {
  const c = $('view'),
    w = c.clientWidth,
    h = c.clientHeight;
  if (!w || !h || !range) return;
  const scale = Math.min(2, window.devicePixelRatio || 1.25);
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  const room = h - 70,
    base = Math.max(0.2, Math.min((w - 42) / range.w, (room - 40) / range.h)),
    s = base * zoom;
  const bw = s * range.w,
    bh = s * range.h;
  dx = clamp(dx, -(w + bw) / 2 + 32, (w + bw) / 2 - 32);
  dy = clamp(dy, -(room + bh) / 2 + 32, (room + bh) / 2 - 32);
  const x = (w - bw) / 2 + dx,
    y = (room - bh) / 2 + dy;
  layout = { s, x, y, w, h: room };
  g.translate(x, y);
  g.shadowColor = '#49381c20';
  g.shadowBlur = 16;
  g.shadowOffsetY = 5;
  g.fillStyle = 'white';
  g.fillRect(-8, -8, bw + 16, bh + 16);
  g.shadowColor = 'transparent';
  paint(g, range, s, view, sel);
  $('zoom').textContent = Math.round(zoom * 100) + '%';
  $('tip').textContent =
    range.w +
    ' × ' +
    range.h +
    ' 格  ·  ' +
    (tool
      ? toolHint()
      : sel !== -1
        ? '高亮 ' + palette[sel].code
        : view === 2 && s < 17
          ? '放大查看色号'
          : view === 0
            ? gridSource
              ? '已保存的网格'
              : '原图取景'
            : '点格子查色号，拖动平移');
}
function resetZoom() {
  dx = dy = 0;
  zoom = 1;
  draw();
}
function zoomAt(f, x = layout.w / 2, y = layout.h / 2) {
  let old = zoom;
  zoom = clamp(zoom * f, 0.5, 16);
  let m = zoom / old;
  dx = m * dx + (1 - m) * (x - layout.w / 2);
  dy = m * dy + (1 - m) * (y - layout.h / 2);
  draw();
}
function active(el, on) {
  el.classList.toggle('on', on);
  el.setAttribute('aria-pressed', String(on));
}
function sync() {
  const group = (id, i) => Array.from($(id).children).forEach((e, j) => active(e, i === j));
  group('views', view);
  group('sizes', custom ? 3 : [52, 104, 156].indexOf(side));
  group('modes', mode);

  $('custom').hidden = !custom;
  group('presets', preset);
  active($('crop'), !!cropRect);
  active($('mirror'), mirrored);
  $('penCode').textContent = palette[brush].code;
  $('presetHint').textContent = $('limit').value + ' 色上限';
  $('tolText').textContent = $('tolerance').value + '%';
  updateShortage();
  updateGuideButton();
  for (const t of ['paint', 'erase', 'fill', 'dropper', 'box', 'move'])
    active($(t), tool === (t === 'move' ? '' : t));
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  $('penColor').style.background = palette[brush].hex;
  $('view').style.cursor = tool ? 'crosshair' : 'grab';
  $('colTitle').textContent = tool ? '选择笔色' : '色号 · 高亮';
  $('banCount').textContent = excluded.size ? '已排除 ' + excluded.size + ' 色' : '缺色替换';
  $('viewSource').lastChild.textContent = gridSource ? '底稿' : '原图';
  $('tuneDot').textContent = ['brightness', 'contrast', 'saturate'].some((x) => $(x).value !== '100')
    ? '已调色'
    : '调色';
  $('toleranceBox').hidden = !$('removeBG').checked;
  all('.mat button').forEach((b) => active(b, +b.dataset.id === (tool ? brush : sel)));
  draw();
}
function mobile(tab) {
  document.querySelector('main').dataset.tab = tab;
  all('[data-page]').forEach((b) => active(b, b.dataset.page === tab));
  draw();
}
