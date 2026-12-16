all('[data-dismiss]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
let replacing = false,
  dest = -1;
function chooseColor(id) {
  replacing = Number.isInteger(id);
  $('query').value = '';
  $('ban').checked = true;
  $('colorTitle').textContent = replacing ? '缺色替换' : '选择画笔颜色';
  $('replaceTop').hidden = $('replaceBottom').hidden = !replacing;
  $('from').replaceChildren(
    ...count(areaFor(-1)).map(([n, a]) => new Option(palette[n].code + ' · ' + a + ' 颗', n)),
  );
  if (replacing) $('from').value = String(id);
  const banned = $('excluded');
  banned.replaceChildren();
  if (excluded.size) {
    const info = document.createElement('div');
    info.textContent = '点击已排除的色号，允许再次使用';
    banned.append(info);
    for (const i of excluded) {
      const b = document.createElement('button');
      b.textContent = palette[i].code + ' ×';
      b.onclick = () => {
        const a = startChange();
        excluded.delete(i);
        commit(a);
        $('paintBox').close();
        say('已允许使用 ' + palette[i].code + '，现有图纸不变');
      };
      banned.append(b);
    }
  }
  if (replacing) recommend();
  else {
    dest = brush;
    showColors();
  }
  $('paintBox').showModal();
}
function recommend() {
  const original = +$('from').value;
  const available = count(areaFor(-1))
    .map((a) => a[0])
    .filter((i) => i !== original && !excluded.has(i));
  const allowed = ids.filter((i) => i !== original && !excluded.has(i));
  dest = nearest(palette[original].v, available.length ? available : allowed);
  $('advice').textContent =
    dest < 0 ? '请先恢复其他色号' : (available.length ? '图内近似色 ' : '色卡近似色 ') + palette[dest].code;
  $('query').value = '';
  showColors();
}
function showColors() {
  const q = $('query').value.trim().toUpperCase(),
    original = +$('from').value;
  const current = count(areaFor(-1)).map((a) => a[0]),
    set = new Set([...current, ...ids]);
  const target = $('swatches');
  target.replaceChildren();
  for (const id of set) {
    const c = palette[id];
    if (excluded.has(id) || (replacing && original === id) || !c.code.includes(q)) continue;
    const b = document.createElement('button');
    b.title = c.code + ' ' + c.hex;
    b.innerHTML = '<i style="background:' + c.hex + '"></i>' + c.code;
    active(b, id === dest);
    b.onclick = () => {
      if (!replacing) {
        brush = id;
        pickTool(['fill', 'box'].includes(tool) ? tool : 'paint');
        $('paintBox').close();
        return;
      }
      dest = id;
      for (let other of target.children) active(other, b === other);
      summaryText();
    };
    target.append(b);
  }
  if (!target.children.length) target.textContent = '没有匹配的色号';
  summaryText();
}
function summaryText() {
  $('applyColor').disabled = dest < 0;
  if (replacing)
    $('summary').textContent =
      dest < 0 ? '暂无可选色' : palette[+$('from').value].code + ' → ' + palette[dest].code;
}
$('applyColor').onclick = () => {
  const original = +$('from').value,
    before = startChange();
  for (let i = 0; i < cells.length; i++)
    if (cells[i] === original) {
      cells[i] = dest;
      if (!$('ban').checked || patches.has(i)) patches.set(i, dest);
    }
  if ($('ban').checked) excluded.add(original);
  brush = dest;
  commit(before);
  $('paintBox').close();
  say('已替换全图的 ' + palette[original].code + '，可撤销');
};
$('from').onchange = $('near').onclick = recommend;
$('query').oninput = showColors;
$('color').onclick = () => chooseColor();
$('replace').onclick = () => chooseColor(sel >= 0 ? sel : count(areaFor(-1))[0]?.[0]);
let draftCrop,
  ratio = 0,
  drag = null;
const cropper = $('cropper');
function drawCrop() {
  const g = cropper.getContext('2d'),
    w = cropper.width,
    h = cropper.height;
  g.clearRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  const [x, y, b, d] = draftCrop.map((n, i) => n * (i % 2 ? h / img.height : w / img.width));
  g.fillStyle = '#12141daa';
  g.beginPath();
  g.rect(0, 0, w, h);
  g.rect(x, y, b, d);
  g.fill('evenodd');
  g.lineWidth = 2;
  g.strokeStyle = '#fff';
  g.strokeRect(x, y, b, d);
  g.strokeStyle = '#fff8';
  g.lineWidth = 1;
  for (let k of [1 / 3, 2 / 3]) {
    g.beginPath();
    g.moveTo(x + b * k, y);
    g.lineTo(x + b * k, y + d);
    g.moveTo(x, y + k * d);
    g.lineTo(x + b, y + k * d);
    g.stroke();
  }
  g.fillStyle = '#f65';
  for (let i of [x, x + b]) for (let j of [y, y + d]) g.fillRect(i - 6, j - 6, 12, 12);
  $('cropSize').textContent = draftCrop.slice(2).map(Math.round).join(' × ') + ' px';
}
function chooseRatio(i) {
  ratio = [0, 1, 3 / 4, 4 / 3][i];
  all('#ratios button').forEach((b, j) => active(b, i === j));
  if (ratio) {
    const w = Math.min(img.width, img.height * ratio),
      h = w / ratio;
    draftCrop = [(img.width - w) / 2, (img.height - h) / 2, w, h];
  }
  drawCrop();
}
$('crop').onclick = () => {
  draftCrop = cropRect?.slice() || [0, 0, img.width, img.height];
  const s = Math.min(1000 / img.width, 800 / img.height);
  cropper.width = Math.max(1, Math.round(img.width * s));
  cropper.height = Math.max(1, Math.round(img.height * s));
  chooseRatio(0);
  $('cropModal').showModal();
};
all('#ratios button').forEach((b, i) => (b.onclick = () => chooseRatio(i)));
$('full').onclick = () => {
  draftCrop = [0, 0, img.width, img.height];
  chooseRatio(0);
};
function cropPoint(e) {
  const r = cropper.getBoundingClientRect();
  return [
    clamp((e.clientX - r.left) / r.width, 0, 1) * img.width,
    clamp((e.clientY - r.top) / r.height, 0, 1) * img.height,
  ];
}
cropper.onpointerdown = (e) => {
  if (drag) return;
  cropper.setPointerCapture(e.pointerId);
  const [x, y] = cropPoint(e),
    [a, b, w, h] = draftCrop;
  const r = cropper.getBoundingClientRect();
  let left = Math.abs(x - a) < Math.abs(x - a - w),
    top = Math.abs(y - b) < Math.abs(y - b - h);
  let corner =
    (Math.abs(x - a - (left ? 0 : w)) * r.width) / img.width < 19 &&
    (Math.abs(y - b - (top ? 0 : h)) * r.height) / img.height < 19;
  const move = !corner && x > a && x < a + w && y > b && y < b + h && (w < img.width || h < img.height);
  drag = {
    id: e.pointerId,
    x: corner ? a + (left ? w : 0) : x,
    y: corner ? b + (top ? h : 0) : y,
    move,
    box: draftCrop,
  };
};
cropper.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const [x, y] = cropPoint(e),
    [a, b, w, h] = drag.box,
    dx = x - drag.x,
    dy = y - drag.y;
  if (drag.move) draftCrop = [clamp(a + dx, 0, img.width - w), clamp(b + dy, 0, img.height - h), w, h];
  else {
    let bw = Math.abs(dx),
      bh = Math.abs(dy);
    if (ratio) {
      bw = Math.min(bw, bh * ratio);
      bh = bw / ratio;
    }
    if (bw < 1 || bh < 1) return;
    draftCrop = [drag.x - (dx < 0 ? bw : 0), drag.y - (dy < 0 ? bh : 0), bw, bh];
  }
  drawCrop();
};
cropper.onpointerup = cropper.onlostpointercapture = cropper.onpointercancel = () => (drag = null);
$('acceptCrop').onclick = () => {
  const box = draftCrop.map(Math.round);
  box[2] = Math.min(box[2], img.width - box[0]);
  box[3] = Math.min(box[3], img.height - box[1]);
  const rect = box[2] === img.width && box[3] === img.height ? null : box;
  $('cropModal').close();
  if (JSON.stringify(rect) !== JSON.stringify(cropRect)) rebuild(() => (cropRect = rect), true);
};
let tuning, applied;
function tunePreview() {
  const c = $('sample'),
    s = Math.min(640 / source.width, 480 / source.height);
  c.width = Math.max(1, source.width * s);
  c.height = Math.max(1, source.height * s);
  const g = c.getContext('2d');
  g.filter = tunes.map((k) => k + '(' + $(k).value + '%)').join(' ');
  g.drawImage(source, 0, 0, c.width, c.height);
  for (let k of tunes) $(k).previousElementSibling.textContent = $(k).value + '%';
}
$('tune').onclick = () => {
  applied = false;
  tuning = options();
  tunePreview();
  $('adjust').showModal();
};
$('adjust').onclose = () => {
  if (!applied) applyOptions(tuning);
};
for (let k of tunes) $(k).oninput = tunePreview;
$('clearTune').onclick = () => {
  tunes.forEach((k) => ($(k).value = 100));
  tunePreview();
};
$('applyTune').onclick = () => {
  applied = true;
  $('adjust').close();
  rebuild();
};
