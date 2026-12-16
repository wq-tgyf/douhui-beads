function sheet(r, index, forPrint = false) {
  const counts = count(r),
    q = forPrint ? 44 : Math.max(25, Math.min(48, Math.floor(3400 / Math.max(r.w, r.h))));
  let gap = Math.round(q * 1.9),
    width = Math.max(1400, q * r.w + gap * 2),
    cols = Math.floor((width - 80) / 212);
  const top = 160 + gap,
    legend = top + q * r.h + gap + 72,
    height = legend + Math.ceil(counts.length / cols) * 66 + 90;
  const c = canvas(width, height),
    g = c.getContext('2d');
  g.fillStyle = 'white';
  g.fillRect(0, 0, width, height);
  function labelAt(str, x, y, size, weight = 500, col = '#282b36') {
    g.fillStyle = col;
    g.font = weight + ' ' + size + 'px "Microsoft YaHei",sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillText(str, x, y);
  }
  let name = index < 0 ? '整张图纸' : '底板 ' + plateName(index);
  labelAt('豆绘   /   ' + name + '     ' + r.w + ' × ' + r.h, 42, 56, 42, 700);
  labelAt(
    label.slice(0, 16) +
      '    ·    MARD 221    ·    ' +
      counts.length +
      ' 色    ·    ' +
      counts.reduce((a, b) => a + b[1], 0) +
      ' 颗' +
      (mirrored ? '    ·    已镜像' : ''),
    44,
    119,
    29,
  );
  g.save();
  g.translate((width - q * r.w) / 2, top);
  paint(g, r, q, 2, -1, true);
  g.restore();
  labelAt('用豆清单    /    每格一颗，白色无字格留空', 42, legend - 36, 31, 700);
  counts.forEach(([id, n], i) => {
    let x = 44 + (i % cols) * ((width - 80) / cols),
      y = legend + Math.floor(i / cols) * 66 + 8;
    let col = palette[id];
    g.fillStyle = col.hex;
    g.fillRect(x, y, 40, 40);
    g.strokeStyle = '#0003';
    g.strokeRect(x, y, 40, 40);
    labelAt(col.code + ' × ' + n, x + 50, y + 21, 24, 600);
  });
  labelAt(
    '格号为整图坐标    ·    橙线为分板边界    ·    仅供对照，请按实物色卡备豆',
    42,
    height - 43,
    24,
    400,
    '#616570',
  );
  return c;
}
function save(blob, suffix) {
  if (!blob) {
    say('导出失败，请选择单块底板重试');
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download =
    label.replace(/[\\/:*?"<>|]/g, '_').slice(0, 45) +
    '-' +
    W +
    'x' +
    H +
    (part < 0 || suffix.startsWith('整图') || suffix.endsWith('.json') || suffix === '整图采购.csv'
      ? ''
      : '-' + plateName(part)) +
    '-' +
    suffix;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function png(chart) {
  try {
    let c;
    if (chart) c = sheet(range, part);
    else {
      const s = Math.ceil(2100 / Math.max(range.w, range.h));
      c = canvas(range.w * s, range.h * s);
      paint(c.getContext('2d'), range, s, 1);
    }
    offerImage(c, chart ? '色号图纸.png' : '成品预览.png');
  } catch (e) {
    say('导出失败，请选择单块底板重试');
  }
}
function csv() {
  const rows = [
    'MARD 色号,颜色 HEX,所需颗数,备齐状态',
    ...materials.map(([i, n]) =>
      [palette[i].code, palette[i].hex, n, checked().has(i) ? '已备齐' : '待备'].join(','),
    ),
  ];
  save(new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }), '备豆清单.csv');
}
function preparePrint() {
  $('paper').replaceChildren();
  const pages = part < 0 ? boards.map((_, i) => i) : [part];
  for (const i of pages) $('paper').append(sheet(boards[i], i, true));
}
function printSheets() {
  preparePrint();
  requestAnimationFrame(() => window.print());
}
window.onbeforeprint = () => {
  if (!$('paper').childElementCount) preparePrint();
};
window.onafterprint = () => $('paper').replaceChildren();
$('print').onclick = $('pdf').onclick = printSheets;
$('chart').onclick = () => png(true);
$('preview').onclick = () => png(false);
$('csv').onclick = $('quick').onclick = csv;
function menu(open) {
  $('menu').hidden = !open;
  $('export').setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => menu(!!e.target.closest('#export') && $('menu').hidden));
$('help').onclick = () => $('info').showModal();
$('close').onclick = () => $('info').close();
