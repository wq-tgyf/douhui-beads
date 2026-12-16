// Store stable MARD codes. Never write the input photograph or a path to disk.
let autoSave = true,
  storageReady = false,
  revision = 0,
  dbPromise;
function projectData() {
  const s = snapshot(),
    code = (id) => (id < 0 ? null : palette[id].code);
  return {
    format: 'douhui-grid',
    version: 1,
    title: label.slice(0, 100),
    width: W,
    height: H,
    boardSize: s.boardSize,
    placed: s.placed,
    duration: Math.floor(s.duration),
    cursor: s.cursor,
    grid: s.cells.map(code),
    overrides: s.patches.map(([n, id]) => [n, code(id)]),
    excluded: s.excluded.map(code),
    checks: s.checks.map(([p, row]) => [p, row.map(code)]),
    settings: s.opts,
    mode,
    preset,
    rot,
    mirrored,
    part,
    brush: code(brush),
    view: view || 1,
  };
}
function readProjectData(data) {
  const codeMap = new Map(palette.map((p, i) => [p.code, i]));
  const must = (ok) => {
    if (!ok) throw Error('作品格式不正确');
  };
  const integer = (n, a, b) => {
    must(Number.isInteger(n) && n >= a && n <= b);
    return n;
  };
  const color = (k) => {
    must(codeMap.has(k));
    return codeMap.get(k);
  };
  const optional = (k) => (k === null ? -1 : color(k));
  must(data.format === 'douhui-grid' && data.version === 1 && typeof data.title === 'string');
  const w = integer(data.width, 1, 156),
    h = integer(data.height, 1, 156),
    l = Math.max(w, h),
    plate = data.boardSize ?? 52,
    last = Math.ceil(w / plate) * Math.ceil(h / plate) - 1;
  must(plate === 29 || plate === 52);
  must(l >= 16 && Array.isArray(data.grid) && data.grid.length === w * h);
  const values = data.grid.map(optional),
    omit = data.excluded.map(color);
  must(new Set(omit).size < ids.length && !values.some((id) => omit.includes(id)));
  const manual = data.overrides.map(([i, c]) => {
    integer(i, 0, w * h - 1);
    const id = optional(c);
    must(id === values[i]);
    return [i, id];
  });
  const done = data.checks.map(([p, row]) => [integer(p, -1, last), row.map(color)]);
  const opts = {};
  for (const k of flags) {
    must(typeof data.settings[k] === 'boolean');
    opts[k] = data.settings[k];
  }
  for (const k of numbers) opts[k] = integer(data.settings[k], +$(k).min, +$(k).max);
  must(typeof data.mirrored === 'boolean');
  return {
    W: w,
    boardSize: plate,
    placed: (data.placed ?? []).map((k) => integer(k, 0, w * h - 1)).filter((k) => values[k] >= 0),
    duration: integer(data.duration ?? 0, 0, Number.MAX_SAFE_INTEGER),
    cursor: integer(data.cursor ?? -1, -1, w * h - 1),
    H: h,
    side: l,
    mode: integer(data.mode, 0, 2),
    preset: integer(data.preset, 0, 2),
    rot: integer(data.rot, 0, 3),
    mirrored: data.mirrored,
    part: integer(data.part, -1, last),
    custom: ![52, 104, 156].includes(l),
    cropRect: null,
    opts,
    cells: values,
    patches: manual,
    excluded: omit,
    checks: done,
    view: integer(data.view, 1, 2),
    brush: color(data.brush),
  };
}
function loadGrid(data) {
  const s = readProjectData(data);
  let pixels = s.cells.slice(),
    w = s.W,
    h = s.H;
  if (s.mirrored) pixels = transformGrid(pixels, w, false);
  for (let t = 0; t < (4 - s.rot) % 4; t++) {
    pixels = transformGrid(pixels, w, true);
    [w, h] = [h, w];
  }
  let c = canvas(w, h),
    g = c.getContext('2d');
  pixels.forEach((id, k) => {
    if (id < 0) return;
    g.fillStyle = palette[id].hex;
    g.fillRect(k % w, Math.floor(k / w), 1, 1);
  });
  img = c;
  demo = false;
  label = data.title.slice(0, 100) || '我的作品';
  gridSource = true;
  baseGrid = s;
  past.length = future.length = 0;
  updateHelp();
  restore(s);
}
function db() {
  if (!dbPromise)
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open('douhui-local-v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('drafts');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  return dbPromise;
}
const draftKey = location.protocol === 'file:' ? location.pathname : location.origin + location.pathname;
async function draftOp(action, value) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('drafts', action === 'get' ? 'readonly' : 'readwrite');
    const store = tx.objectStore('drafts');
    const req =
      action === 'get'
        ? store.get(draftKey)
        : action === 'put'
          ? store.put(value, draftKey)
          : store.delete(draftKey);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}
function statusText(t) {
  $('saved').lastChild.textContent = t;
  $('draftState').textContent = t;
}
async function saveDraft() {
  if (!storageReady || !autoSave || !cells) return;
  const r = ++revision;
  try {
    statusText('正在保存网格');
    await draftOp('put', projectData());
    if (revision === r) statusText('网格已保存到本机');
  } catch {
    if (revision === r) statusText('无法自动保存，请导出作品');
  }
}
async function boot() {
  newPicture();
  const initial = committed;
  try {
    const data = await draftOp('get');
    if (data && committed === initial && !seq) {
      loadGrid(data);
      statusText('已恢复本机草稿');
    } else statusText('本机自动保存');
  } catch {
    statusText('草稿读取失败，请导出作品');
  }
  storageReady = true;
  if (seq) saveDraft();
}
async function importProject(file) {
  if (!file) return;
  const ticket = ++seq;
  try {
    if (file.size > 4000000) throw Error();
    const data = JSON.parse(await file.text());
    if (ticket !== seq) return;
    loadGrid(data);
    mobile('studio');
    $('projects').close();
    say('作品已打开');
  } catch {
    say('无法读取，请使用豆绘导出的 JSON 作品文件');
  }
}
function downloadProject() {
  save(new Blob([JSON.stringify(projectData())], { type: 'application/json' }), '豆绘作品.json');
}
$('projectOut').onclick = $('saveProject').onclick = downloadProject;
$('project').onclick = () => $('projects').showModal();
$('readProject').onclick = () => $('projectFile').click();
$('projectFile').onchange = (e) => {
  importProject(e.target.files[0]);
  e.target.value = '';
};
$('loadDemo').onclick = () => {
  ++seq;
  img = kitten();
  demo = true;
  gridSource = false;
  baseGrid = null;
  label = '花花橘猫';
  newPicture();
  $('projects').close();
  mobile('studio');
};
$('noDraft').onclick = async () => {
  if (!autoSave) {
    autoSave = true;
    $('noDraft').textContent = '清除本机草稿';
    await saveDraft();
    return;
  }
  if (!confirm('清除已保存的本机草稿，并暂停本页自动保存？当前画布会保留。')) return;
  autoSave = false;
  revision++;
  try {
    await draftOp('delete');
    statusText('草稿已清除，本页暂停自动保存');
    $('noDraft').textContent = '恢复自动保存';
  } catch {
    statusText('清除失败');
    autoSave = true;
  }
};
