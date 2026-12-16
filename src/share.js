// Keep original direction and mirror exports separate from editor history.
function offerImage(c, name) {
  c.toBlob((blob) => {
    if (!blob) return say('图片生成失败，请试试单块底板');
    if (!matchMedia('(max-width:945px), (pointer: coarse)').matches) return save(blob, name);
    const dlg = $('savePhoto'),
      imgURL = URL.createObjectURL(blob);
    $('phoneImage').src = imgURL;
    const file = new File([blob], name, { type: 'image/png' });
    $('sharePhoto').hidden = !navigator.canShare?.({ files: [file] });
    $('sharePhoto').onclick = async () => {
      try {
        await navigator.share({ files: [file] });
      } catch (e) {
        if (e.name !== 'AbortError') $('sharePhoto').hidden = true;
      }
    };
    $('getPhoto').onclick = () => save(blob, name);
    dlg.onclose = () => {
      URL.revokeObjectURL(imgURL);
      $('phoneImage').removeAttribute('src');
      $('sharePhoto').onclick = $('getPhoto').onclick = null;
    };
    dlg.showModal();
  }, 'image/png');
}
function orientationSheet(wantMirror) {
  // Orient the complete work before dividing it. Reversing individual panels
  // would give the wrong order for partial edge panels.
  const previous = cells,
    oldMirror = mirrored;
  let flat;
  try {
    if (mirrored !== wantMirror) cells = transformGrid(cells, W, false);
    mirrored = wantMirror;
    flat = sheet(areaFor(-1), -1);
  } finally {
    cells = previous;
    mirrored = oldMirror;
  }
  offerImage(flat, wantMirror ? '整图镜像.png' : '整图正向.png');
}
function materialImage() {
  const rows = count(areaFor(-1)),
    cols = rows.length > 65 ? 2 : 1,
    w = 1080,
    h = 304 + Math.ceil(rows.length / cols) * 86;
  const c = canvas(w, h),
    g = c.getContext('2d');
  g.fillStyle = '#fffaf5';
  g.fillRect(0, 0, w, h);
  const title = (s, x, y, size, color = '#26272d', bold = 500) => {
    g.fillStyle = color;
    g.font = bold + ' ' + size + 'px "Microsoft YaHei",sans-serif';
    g.fillText(s, x, y);
  };
  title('豆绘   /   备豆清单', 60, 82, 48, '#d64b2e', 700);
  title(
    W +
      ' × ' +
      H +
      ' 格    ·    ' +
      rows.length +
      ' 色    ·    ' +
      fmt(rows.reduce((n, row) => n + row[1], 0)) +
      ' 颗',
    60,
    150,
    34,
  );
  title('MARD 221     /     整张图纸', 60, 206, 27, '#746e69');
  const span = (w - 100) / cols;
  rows.forEach(([id, n], i) => {
    const x = 50 + (i % cols) * span,
      y = 242 + Math.floor(i / cols) * 86;
    g.fillStyle = '#fff';
    g.fillRect(x, y, span - 9, 80);
    const col = palette[id];
    g.fillStyle = col.hex;
    g.fillRect(x + 20, y + 13, 54, 54);
    g.strokeStyle = '#0002';
    g.strokeRect(x + 20, y + 13, 54, 54);
    title(col.code, x + 101, y + 51, 32, '#292832', 700);
    if (cols === 1) title(col.hex, x + 320, y + 50, 27, '#847d78');
    g.textAlign = 'right';
    title(fmt(n) + ' 颗', x + span - 28, y + 51, 32);
    g.textAlign = 'left';
  });
  offerImage(c, '整图备豆清单.png');
}
function flatPreview() {
  const q = Math.max(12, Math.ceil(1750 / Math.max(range.w, range.h)));
  const c = canvas(range.w * q, range.h * q),
    g = c.getContext('2d');
  // Approximate fused edges, leaving unoccupied cells transparent.
  visit(range, (id, i, j) => {
    if (id < 0) return;
    const x = i * q,
      y = j * q;
    g.fillStyle = palette[id].hex;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, q + 0.3, q + 0.3, q * 0.12);
    else g.rect(x, y, q + 0.3, q + 0.3);
    g.fill();
    g.strokeStyle = 'rgba(45,20,8,.055)';
    g.lineWidth = q * 0.045;
    g.stroke();
  });
  offerImage(c, '熨烫模拟.png');
}
$('plainOut').onclick = () => orientationSheet(false);
$('flipOut').onclick = () => orientationSheet(true);
$('longOut').onclick = materialImage;
$('flatOut').onclick = flatPreview;
$('camera').onclick = () => $('cameraFile').click();
$('cameraFile').onchange = (e) => {
  loadFile(e.target.files[0]);
  e.target.value = '';
};
$('plateSize').onchange = (e) => {
  const before = startChange();
  boardSize = Number(e.target.value);
  part = -1;
  for (const p of checks.keys()) if (p !== -1) checks.delete(p);
  commit(before, true);
};
// Non-editing long presses inspect one cell without altering the canvas.
let holdStart = null,
  readTimer = 0,
  readoutOpen = false;
function hideReadout() {
  clearTimeout(readTimer);
  holdStart = null;
  readoutOpen = false;
  $('editorReadout').hidden = true;
}
v.addEventListener('pointerdown', (e) => {
  if (tool || pointers.size !== 1) return hideReadout();
  holdStart = { x: e.offsetX, y: e.offsetY };
  const hit = cellAt(holdStart);
  if (!hit) return;
  readTimer = setTimeout(() => {
    if (!holdStart || pointers.size !== 1) return;
    const id = cells[hit.k];
    $('editorReadout').textContent =
      hit.y + 1 + ' 行 · ' + (hit.x + 1) + ' 列 · ' + (id === -1 ? '留空' : palette[id].code);
    readoutOpen = true;
    $('editorReadout').hidden = false;
    moved = true;
  }, 420);
});
v.addEventListener('pointermove', (e) => {
  if (holdStart && Math.hypot(e.offsetX - holdStart.x, e.offsetY - holdStart.y) > 5) hideReadout();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  v.addEventListener(type, hideReadout);
v.oncontextmenu = (e) => {
  if (readoutOpen || holdStart) e.preventDefault();
};
