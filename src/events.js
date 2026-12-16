function setLimit(n) {
  n = clamp(Math.round(n) || 2, 2, 48);
  $('limit').value = $('number').value = n;
}
let seq = 0;
async function loadFile(file) {
  if (!file) return;
  if ($('guide').open || $('redraw').open) return;
  if (file.name.toLowerCase().endsWith('.json')) return importProject(file);
  if (!/^image\/(png|jpeg|webp|bmp|gif)$/i.test(file.type)) {
    say('请选择 PNG、JPG、WebP、BMP 或 GIF 图片');
    return;
  }
  const n = ++seq;
  try {
    const url = await new Promise((res, rej) => {
      let rd = new FileReader();
      rd.onload = () => res(rd.result);
      rd.onerror = rej;
      rd.readAsDataURL(file);
    });
    const pic = new Image();
    pic.src = url;
    await pic.decode();
    if (n !== seq) return;
    if ($('guide').open || $('redraw').open) return;
    img = pic;
    label = file.name.replace(/\.[^.]*$/, '') || '我的图纸';
    demo = false;
    gridSource = false;
    baseGrid = null;
    mobile('studio');
    newPicture();
  } catch (err) {
    say('图片未能读取，请换一张 PNG 或 JPG');
  }
}
$('pick').onclick = $('mobilePick').onclick = () => $('file').click();
$('file').onchange = (e) => {
  loadFile(e.target.files[0]);
  e.target.value = '';
};
document.ondragover = (e) => {
  e.preventDefault();
  document.body.classList.add('over');
};
document.ondragleave = (e) => {
  if (!e.relatedTarget) document.body.classList.remove('over');
};
document.ondrop = (e) => {
  e.preventDefault();
  document.body.classList.remove('over');
  loadFile(e.dataTransfer.files[0]);
};
document.onpaste = (e) => {
  if (e.clipboardData.files.length) loadFile(e.clipboardData.files[0]);
};
all('[data-page]').forEach((e) => (e.onclick = () => mobile(e.dataset.page)));
all('#views button').forEach(
  (e, i) =>
    (e.onclick = () => {
      view = i;
      tool = '';
      sel = -1;
      sync();
    }),
);
$('zoomOut').onclick = () => zoomAt(1 / 1.35);
$('zoomIn').onclick = () => zoomAt(1.35);
$('fit').onclick = $('zoom').onclick = resetZoom;

$('reset').onclick = () => {
  if (gridSource && baseGrid) {
    past.push(prior());
    future.length = 0;
    restore(baseGrid);
    return;
  }
  rebuild(defaults, true);
};
all('#presets button').forEach(
  (b, i) =>
    (b.onclick = () =>
      rebuild(() => {
        preset = i;
        setLimit([12, 16, 36][i]);
        $('smooth').checked = i !== 2;
      })),
);
all('#sizes button').forEach(
  (e, i) =>
    (e.onclick = () => {
      if (e.classList.contains('on')) return;
      rebuild(() => {
        custom = i === 3;
        side = custom ? clamp(Math.round(+$('len').value) || 64, 16, 156) : [52, 104, 156][i];
      }, true);
    }),
);
$('len').onchange = (e) =>
  rebuild(() => {
    side = clamp(Math.round(+e.target.value) || 52, 16, 156);
    e.target.value = side;
  }, true);
all('#modes button').forEach(
  (e, i) =>
    (e.onclick = () => {
      if (mode !== i) rebuild(() => (mode = i));
    }),
);
$('rotate').onclick = () => geometric(true);
$('mirror').onclick = () => geometric(false);
for (const k of flags) $(k).onchange = () => rebuild();
$('less').onclick = () => rebuild(() => setLimit(+$('limit').value - 1));
$('more').onclick = () => rebuild(() => setLimit(+$('limit').value + 1));
$('number').onchange = (e) => rebuild(() => setLimit(+e.target.value));
$('limit').oninput = (e) => setLimit(+e.target.value);
$('tolerance').oninput = (e) => ($('tolText').textContent = e.target.value + '%');
$('tolerance').onchange = $('limit').onchange = () => rebuild();
$('board').onchange = (e) => {
  part = +e.target.value;
  updateRange();
  saveDraft();
};
$('clear').onclick = () => {
  checked().clear();
  refresh();
  saveDraft();
};
new ResizeObserver(draw).observe($('stage'));
boot();
