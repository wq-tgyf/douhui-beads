// Placement is keyed by the absolute grid index. Materials checkmarks remain independent.
let placed = new Set(),
  guideIndex = -1,
  elapsed = 0,
  clockStart = null,
  tick = null,
  lockHandle = null,
  keepLit = false;
const gd = $('guide'),
  gc = $('gCanvas'),
  gg = gc.getContext('2d');
let filterId = -1,
  scope,
  scopeItems = [],
  filtered = [],
  guideActions = [],
  guideZoom = 1,
  panX = 0,
  panY = 0,
  geometry,
  totalBeads = 0;
function resetProgress() {
  placed.clear();
  guideIndex = -1;
  elapsed = 0;
  clockStart = null;
  guideActions = [];
}
function guideTime() {
  return elapsed + (clockStart === null ? 0 : performance.now() - clockStart);
}
function updateGuideButton() {
  const btn = $('startGuide');
  btn.lastChild.textContent = placed.size ? '继续拼豆' : '专注拼豆';
  btn.disabled = !cells.some((i) => i >= 0);
}
function showTime() {
  const secs = Math.floor(guideTime() / 1000);
  $('clockText').textContent = [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
    .slice(secs < 3600 ? 1 : 0)
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  $('runText').textContent = clockStart === null ? '继续' : '暂停';
}
function timer(play) {
  elapsed = guideTime();
  clockStart = play ? performance.now() : null;
  showTime();
}
async function light() {
  const old = lockHandle;
  lockHandle = null;
  if (old) await old.release().catch(() => {});
  if (keepLit && gd.open && !document.hidden) {
    try {
      const handle = await navigator.wakeLock.request('screen');
      if (keepLit && gd.open) lockHandle = handle;
      else await handle.release();
    } catch {
      keepLit = false;
      $('keepAwake').textContent = '常亮不可用';
    }
  }
  active($('keepAwake'), !!lockHandle);
}
$('keepAwake').hidden = !navigator.wakeLock;
$('keepAwake').onclick = () => {
  keepLit = !keepLit;
  light();
};
$('fullGuide').hidden = !document.fullscreenEnabled;
$('fullGuide').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('fullGuide').hidden = true;
  }
};
$('toggleTime').onclick = () => {
  timer(clockStart === null);
  saveDraft();
};
document.addEventListener('visibilitychange', () => {
  if (!gd.open) return;
  if (document.hidden) {
    timer(false);
    saveDraft();
  }
  light();
});
window.addEventListener('pagehide', () => {
  if (gd.open) saveDraft();
});
function nextPending(after = -1) {
  if (!filtered.length) return -1;
  const start = filtered.indexOf(after);
  for (let step = 1; step <= filtered.length; step++) {
    const k = filtered[(start + step) % filtered.length];
    if (!placed.has(k)) return k;
  }
  return -1;
}
function within() {
  return guideIndex >= 0 && !placed.has(guideIndex) && filtered.includes(guideIndex);
}
function applyFilter(id, locate = true) {
  filterId = id;
  $('gColor').value = String(id);
  filtered = scopeItems.filter((k) => id === -1 || cells[k] === id);
  if (!within()) guideIndex = nextPending();
  syncGuide();
  if (locate) jumpTo(false);
}
function choosePlate(p, keep = false) {
  $('gBoard').value = String(p);
  scope = areaFor(p);
  scopeItems = [];
  visit(scope, (id, i, j, k) => {
    if (id >= 0) scopeItems.push(k);
  });
  const colorList = count(scope);
  $('gColor').replaceChildren(new Option('所有色号', '-1'));
  $('gPalette').replaceChildren();
  for (const [id, n] of colorList) {
    const c = palette[id];
    $('gColor').add(new Option(c.code + ' · ' + n + ' 颗', id));
    const b = document.createElement('button');
    b.dataset.color = id;
    b.innerHTML = '<i style="background:' + c.hex + '"></i>' + c.code + '<small></small>';
    b.onclick = () => applyFilter(filterId === id ? -1 : id);
    $('gPalette').append(b);
  }
  guideZoom = 1;
  panX = panY = 0;
  applyFilter(keep && colorList.some(([c]) => c === filterId) ? filterId : -1, false);
}
function syncGuide() {
  const pct = placed.size === totalBeads ? 100 : Math.floor((100 * placed.size) / Math.max(1, totalBeads));
  $('gStats').textContent = fmt(placed.size) + ' / ' + fmt(totalBeads) + ' 颗';
  $('gProgress').style.width = pct + '%';
  $('gPercent').textContent = pct + '%';
  let left = 0;
  const done = new Map();
  for (const k of scopeItems) if (placed.has(k)) done.set(cells[k], (done.get(cells[k]) || 0) + 1);
  for (const k of filtered) if (!placed.has(k)) left++;
  const totals = new Map(count(scope));
  for (const button of $('gPalette').children) {
    const id = +button.dataset.color;
    active(button, id === filterId);
    button.querySelector('small').textContent = (done.get(id) || 0) + ' / ' + totals.get(id);
  }
  const current = within();
  if (current) {
    const c = palette[cells[guideIndex]];
    $('gWhere').textContent =
      c.code + ' · ' + (Math.floor(guideIndex / W) + 1) + ' 行 ' + ((guideIndex % W) + 1) + ' 列';
    $('gDot').style.background = c.hex;
  } else {
    $('gWhere').textContent =
      placed.size === totalBeads
        ? '整张图纸已完成'
        : !filtered.length
          ? '此底板为空'
          : filterId < 0
            ? '这块已完成'
            : '此色已完成';
    $('gDot').style.background = '#23846e';
  }
  $('gLeft').textContent =
    (filterId < 0 ? '当前范围' : palette[filterId].code) + ' 剩余 ' + fmt(left) + ' 颗';
  $('gRow').textContent = filterId < 0 ? '完成本行' : '本行同色';
  $('gDone').textContent = current
    ? '完成这一颗'
    : placed.size === totalBeads
      ? '完成并返回'
      : '切换到未完成';
  $('gRow').disabled = $('gJump').disabled = !current;
  $('gUndo').disabled = !guideActions.length;
  if (placed.size === totalBeads) timer(false);
  drawGuide();
}
function guideChange(keys, setTo) {
  const changed = keys.filter((k) => cells[k] >= 0 && placed.has(k) !== setTo);
  if (!changed.length) return;
  guideActions.push({ keys: changed, previous: guideIndex, setTo, p: +$('gBoard').value, color: filterId });
  if (guideActions.length > 100) guideActions.shift();
  for (const k of changed)
    if (setTo) placed.add(k);
    else placed.delete(k);
  guideIndex = setTo ? nextPending(changed.at(-1)) : changed[0];
  syncGuide();
  jumpTo(false);
  saveDraft();
}
$('gDone').onclick = () => {
  if (within()) return guideChange([guideIndex], true);
  if (placed.size === totalBeads) return gd.close();
  if (scopeItems.some((i) => !placed.has(i))) applyFilter(-1);
  else {
    choosePlate(-1);
    jumpTo(false);
  }
};
$('gRow').onclick = () => {
  if (!within()) return;
  const row = Math.floor(guideIndex / W);
  guideChange(
    filtered.filter((i) => Math.floor(i / W) === row),
    true,
  );
};
$('gUndo').onclick = () => {
  const a = guideActions.pop();
  if (!a) return;
  for (const i of a.keys)
    if (a.setTo) placed.delete(i);
    else placed.add(i);
  guideIndex = a.previous;
  filterId = a.color;
  choosePlate(a.p, true);
  saveDraft();
};
$('gReset').onclick = () => {
  if (!placed.size || !confirm('清空整张图纸的跟拼标记？图纸、用时和备料记录保留。')) return;
  guideChange([...placed], false);
  choosePlate(-1);
};
$('gColor').onchange = (e) => applyFilter(+e.target.value);
$('gBoard').onchange = (e) => choosePlate(+e.target.value, true);
function drawGuide() {
  if (!gd.open || !scope) return;
  const w = gc.clientWidth,
    h = gc.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(2, devicePixelRatio || 1);
  gc.width = w * ratio;
  gc.height = h * ratio;
  gg.scale(ratio, ratio);
  const base = Math.max(0.25, Math.min((w - 60) / scope.w, (h - 50) / scope.h)),
    s = base * guideZoom;
  const bw = s * scope.w,
    bh = s * scope.h;
  const xmax = Math.max(0, (bw - w) / 2 + 40),
    ymax = Math.max(0, (bh - h) / 2 + 40);
  panX = clamp(panX, -xmax, xmax);
  panY = clamp(panY, -ymax, ymax);
  const x = (w - bw) / 2 + panX,
    y = (h - bh) / 2 + panY;
  geometry = { w, h, s, x, y, base };
  gg.textBaseline = 'middle';
  gg.textAlign = 'center';
  gg.fillStyle = '#fff';
  gg.fillRect(x, y, bw, bh);
  const ix = Math.max(0, Math.floor(-x / s)),
    iy = Math.max(0, Math.floor(-y / s));
  const ex = Math.min(scope.w, Math.ceil((w - x) / s)),
    ey = Math.min(scope.h, Math.ceil((h - y) / s));
  for (let j = iy; j < ey; j++)
    for (let i = ix; i < ex; i++) {
      const k = (scope.y + j) * W + i + scope.x,
        id = cells[k];
      if (id < 0) continue;
      const a = x + i * s,
        b = y + j * s,
        c = palette[id],
        marked = placed.has(k),
        muted = filterId !== -1 && filterId !== id;
      gg.globalAlpha = muted ? 0.095 : marked ? 0.34 : 1;
      gg.fillStyle = c.hex;
      gg.fillRect(a, b, s + 0.2, s + 0.2);
      gg.globalAlpha = 1;
      if (!muted && s >= 18) {
        gg.font = '700 ' + Math.min(s * 0.43, 21) + 'px Arial';
        gg.fillStyle = marked ? '#125a48' : c.ink;
        gg.fillText(marked ? '✓' : c.code, a + s / 2, b + s / 2);
      }
    }
  for (let dim = 0; dim < 2; dim++) {
    const offset = dim ? scope.y : scope.x;
    for (let i = dim ? iy : ix; i <= (dim ? ey : ex); i++) {
      const at = (dim ? y : x) + s * i,
        major = (i + offset) % 5 === 0,
        edge = (i + offset) % boardSize === 0;
      if (!edge && !major && s < 9) continue;
      gg.strokeStyle = edge ? '#d35235' : major ? '#2b354b66' : '#2b354b26';
      gg.lineWidth = edge ? 1.8 : major ? 1 : 0.6;
      gg.beginPath();
      gg.moveTo(dim ? x : at, dim ? at : y);
      gg.lineTo(dim ? x + bw : at, dim ? at : y + bh);
      gg.stroke();
    }
  }
  if (within()) {
    const i = (guideIndex % W) - scope.x,
      j = Math.floor(guideIndex / W) - scope.y,
      a = x + i * s,
      b = y + j * s;
    gg.fillStyle = '#fa65331c';
    gg.fillRect(x, b, bw, s);
    gg.fillRect(a, y, s, bh);
    gg.lineWidth = 4;
    gg.strokeStyle = '#fff';
    gg.strokeRect(a, b, s, s);
    gg.lineWidth = 2;
    gg.strokeStyle = '#ff4922';
    gg.strokeRect(a - 1, b - 1, s + 2, s + 2);
  }
  gg.font = '600 11px Arial';
  gg.fillStyle = '#4f5869';
  for (let i = ix; i < ex; i++)
    if (s > 26 || ((i + scope.x + 1) % 5 === 0 && s > 5))
      gg.fillText(i + scope.x + 1, x + (i + 0.5) * s, y - 12);
  for (let j = iy; j < ey; j++)
    if (s > 15 || ((j + scope.y + 1) % 5 === 0 && s > 4))
      gg.fillText(j + scope.y + 1, x - 16, y + (j + 0.5) * s);
}
function jumpTo(enlarge = true) {
  if (!geometry || !within()) return;
  const { base, w, h, x, y, s } = geometry,
    i = (guideIndex % W) - scope.x + 0.5,
    j = Math.floor(guideIndex / W) - scope.y + 0.5;
  if (!enlarge && x + i * s > 16 && y + j * s > 16 && x + i * s < w - 16 && y + j * s < h - 16) return;
  if (enlarge) guideZoom = Math.max(guideZoom, Math.min(45, 30 / base));
  panX = (scope.w / 2 - i) * base * guideZoom;
  panY = (scope.h / 2 - j) * base * guideZoom;
  drawGuide();
}
function gScale(f, x = geometry.w / 2, y = geometry.h / 2) {
  const next = clamp(guideZoom * f, 1, 45),
    mul = next / guideZoom;
  panX = panX * mul + (1 - mul) * (x - geometry.w / 2);
  panY = panY * mul + (1 - mul) * (y - geometry.h / 2);
  guideZoom = next;
  drawGuide();
}
$('gJump').onclick = () => jumpTo();
$('gPlus').onclick = () => gScale(1.4);
$('gMinus').onclick = () => gScale(1 / 1.4);
$('gFit').onclick = () => {
  guideZoom = 1;
  panX = panY = 0;
  drawGuide();
};
const touches = new Map();
let gesture = false,
  holdTimer;
function gap() {
  const [a, b] = touches.values();
  return Math.hypot(a.x - b.x, a.y - b.y) || 1;
}
function atGuide(x, y) {
  const i = Math.floor((x - geometry.x) / geometry.s),
    j = Math.floor((y - geometry.y) / geometry.s);
  if (i < 0 || j < 0 || i >= scope.w || j >= scope.h) return -1;
  return (j + scope.y) * W + i + scope.x;
}
gc.onpointerdown = (e) => {
  gc.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  gesture = touches.size > 1;
  clearTimeout(holdTimer);
  if (!gesture)
    holdTimer = setTimeout(() => {
      gesture = true;
      const k = atGuide(e.offsetX, e.offsetY);
      if (cells[k] >= 0) {
        guideIndex = k;
        applyFilter(cells[k]);
        $('gHelp').textContent =
          '已选 ' +
          palette[cells[k]].code +
          ' · ' +
          (Math.floor(k / W) + 1) +
          ' 行 ' +
          ((k % W) + 1) +
          ' 列';
      }
    }, 460);
};
gc.oncontextmenu = (e) => e.preventDefault();
gc.onpointermove = (e) => {
  const p = touches.get(e.pointerId);
  if (!p) return;
  const x = e.offsetX,
    y = e.offsetY;
  if (!gesture && Math.hypot(x - p.x, y - p.y) < 5) return;
  gesture = true;
  clearTimeout(holdTimer);
  const lastGap = touches.size > 1 ? gap() : 0;
  touches.set(e.pointerId, { x, y });
  if (lastGap) {
    const [a, b] = touches.values();
    gScale(gap() / lastGap, (a.x + b.x) / 2, (a.y + b.y) / 2);
  } else {
    panX += x - p.x;
    panY += y - p.y;
    drawGuide();
  }
};
gc.onpointerup = (e) => {
  clearTimeout(holdTimer);
  if (!touches.delete(e.pointerId) || gesture) return;
  const k = atGuide(e.offsetX, e.offsetY);
  if (cells[k] >= 0 && (filterId === -1 || cells[k] === filterId)) guideChange([k], !placed.has(k));
};
gc.onpointercancel = gc.onlostpointercapture = (e) => {
  if (touches.delete(e.pointerId)) clearTimeout(holdTimer);
};
gc.onwheel = (e) => {
  e.preventDefault();
  gScale(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.offsetX, e.offsetY);
};
new ResizeObserver(drawGuide).observe(gc);
$('startGuide').onclick = () => {
  if (stroke || !cells.some((i) => i >= 0)) return;
  guideActions = [];
  totalBeads = cells.filter((n) => n >= 0).length;
  $('guideLabel').textContent = label + ' · ' + W + ' × ' + H;
  $('gBoard').replaceChildren(...Array.from($('board').options, (o) => new Option(o.text, o.value)));
  $('gBoard').disabled = boards.length === 1;
  gd.showModal();
  choosePlate(part);
  timer(placed.size < totalBeads);
  let n = 0;
  tick = setInterval(() => {
    showTime();
    if (++n % 15 === 0 && clockStart !== null) saveDraft();
  }, 1000);
};
$('guideClose').onclick = () => gd.close();
gd.onclose = () => {
  clearTimeout(holdTimer);
  clearInterval(tick);
  touches.clear();
  timer(false);
  keepLit = false;
  light();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  updateGuideButton();
  saveDraft();
};
