// An isolated staging area. No edit, clipboard or file selection triggers a paid request.
const aiDialog = $('redraw'),
  aiInputCanvas = $('aiBefore'),
  aiOutputCanvas = $('aiAfter');
const aiError = {
  size: '参考图过大，请先裁剪。',
  image: '图片无法读取，请选择 PNG、JPG 或 WebP。',
  format: '风格或图片格式不受支持。',
  auth: '服务未通过授权，请检查本机 API 配置。',
  configuration: '本机服务还没有配置密钥。',
  access: '当前 API 账户没有该模型的访问权限。',
  limit: '已达到服务限额或调用频率上限，请稍后再试。',
  busy: '本机已有一个任务正在处理，请稍候。',
  duplicate: '同一任务已经提交，请勿重复发送。',
  origin: '请在本机服务打开的页面使用此功能。',
  model: '当前模型不可用，请检查服务端的模型设置。',
  response: '服务没有返回可用的 PNG 图片。',
  unsupported: '当前图片或参数未被模型接受，请更换素材或模型。',
  timeout: '等待超时，服务方可能已处理请求。再次提交前请查看 API 用量。',
  network: '连接中断，尚未确认生成结果。请先查看 API 用量，程序不会自动重试。',
};
let aiStyle = 'portrait',
  aiReference = null,
  aiResult = null,
  aiJob = null,
  aiConfig = null,
  aiCandidate = null,
  aiGridView = false,
  aiRound = 0;
const aiCanConnect = location.protocol === 'http:' && location.hostname === '127.0.0.1';
function aiNotice(msg, tone = '') {
  $('aiStatus').textContent = msg;
  $('aiStatus').dataset.tone = tone;
}
function aiControls() {
  const busy = !!aiJob;
  $('aiRun').disabled = busy || !aiConfig?.ready || !aiReference || !$('aiConsent').checked;
  $('aiRun').textContent = busy ? '正在生成…' : aiResult ? '重新生成一张' : '生成一张';
  $('aiApply').disabled = busy || !aiCandidate?.count;
  $('aiSave').disabled = busy || !aiResult;
  $('aiStop').hidden = !busy;
  $('aiUse').disabled = busy || demo || gridSource;
  $('aiSelect').disabled = $('aiBring').disabled = $('aiConsent').disabled = busy;
  all('#aiStyles button').forEach((b) => (b.disabled = busy));
}
async function aiService() {
  aiConfig = null;
  $('aiConsentRow').hidden = true;
  $('aiMode').textContent = '本地导入';
  $('aiPolicy').textContent =
    '双击打开的是离线版。可复制提示词并导入已有重绘图。如需直接生成，请运行项目中的启动脚本并打开本机服务页。';
  aiControls();
  if (!aiCanConnect) return;
  try {
    const reply = await fetch('/api/ai/status', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!reply.ok || !aiDialog.open) throw Error();
    const config = await reply.json();
    if (config.version !== 1) throw Error();
    aiConfig = config;
    $('aiMode').textContent = config.ready ? '本机服务已配置' : '未配置 API';
    $('aiPolicy').textContent = config.ready
      ? '模型 ' +
        config.model +
        '。仅发送左侧取景图与风格提示词。本机服务不落盘，云端数据处理按 OpenAI API 政策执行。生成有费用，调色和预览免费。'
      : '本机服务未读取到 OPENAI_API_KEY。请在本机配置环境变量后重启，或直接导入已有重绘图。';
    $('aiConsentRow').hidden = !config.ready;
  } catch {
    $('aiPolicy').textContent = '无法连接豆绘本机服务，仍可导入已有重绘图。';
  }
  aiControls();
}
function drawStaged(target, pic) {
  const g = target.getContext('2d');
  target.classList.toggle('ready', !!pic);
  target.width = pic?.width || 1;
  target.height = pic?.height || 1;
  if (pic) g.drawImage(pic, 0, 0);
}
function flattened(input, limit) {
  const w = input.naturalWidth || input.width,
    h = input.naturalHeight || input.height;
  if (!w || !h) throw Error('image');
  const scale = Math.min(1, limit / Math.max(w, h));
  const c = canvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(input, 0, 0, c.width, c.height);
  return c;
}
async function readAiImage(file, limit) {
  if (!file || file.size > 32 * 1024 * 1024) throw Error('size');
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error('image');
  const url = URL.createObjectURL(file);
  try {
    const pic = new Image();
    pic.src = url;
    await pic.decode();
    return flattened(pic, limit);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function referenceQuality(pic) {
  if (!pic) return '';
  const c = flattened(pic, 144),
    g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let sum = 0,
    n = 0,
    sq = 0;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3] > 90) {
      const v = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += v;
      sq += v * v;
      n++;
    }
  if (!n) return '图像为空，请更换照片。';
  const mean = sum / n,
    sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
  return [
    pic.width + ' × ' + pic.height + ' px',
    Math.min(pic.width, pic.height) < 320 ? '分辨率较低' : '',
    mean < 48 ? '建议选用更明亮的照片' : mean > 227 ? '画面较亮，留意面部细节' : '',
    sd < 19 ? '对比度偏低' : '',
    Math.max(pic.width, pic.height) > 2.3 * Math.min(pic.width, pic.height) ? '建议先裁剪到人物附近' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
function clearAiResult() {
  aiCandidate = aiResult = null;
  aiGridView = false;
  $('aiOptions').hidden = $('aiViews').hidden = true;
  $('aiAfterLabel').textContent = '重绘结果';
  $('aiWaiting').hidden = false;
  drawStaged(aiOutputCanvas, null);
}
function setReference(pic) {
  aiReference = pic;
  $('aiConsent').checked = false;
  drawStaged(aiInputCanvas, pic);
  $('aiEmpty').hidden = !!pic;
  $('aiSourceNote').textContent = referenceQuality(pic);
  clearAiResult();
  aiControls();
}
function displayAiResult() {
  if (!aiResult) return;
  const grid = aiCandidate;
  if (aiGridView && grid) {
    const unit = Math.max(5, Math.floor(920 / Math.max(grid.w, grid.h)));
    aiOutputCanvas.width = unit * grid.w;
    aiOutputCanvas.height = unit * grid.h;
    const g = aiOutputCanvas.getContext('2d');
    grid.values.forEach((id, k) => {
      if (id >= 0) g.drawImage(bead(id), (k % grid.w) * unit, Math.floor(k / grid.w) * unit, unit, unit);
    });
    aiOutputCanvas.classList.add('ready');
  } else drawStaged(aiOutputCanvas, aiResult);
  $('aiAfterLabel').textContent = aiGridView ? '拼豆预览' : '重绘结果';
  all('#aiViews button').forEach((b, i) => active(b, (i === 1) === aiGridView));
}
function gridReport(grid) {
  const a = grid.values,
    w = grid.w,
    seen = new Set(),
    colors = new Set();
  let count = 0,
    groups = 0,
    edges = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] < 0) continue;
    count++;
    colors.add(a[i]);
    if (i < w || i >= a.length - w || i % w === 0 || i % w === w - 1) edges++;
    if (seen.has(i)) continue;
    const queue = [i];
    seen.add(i);
    groups++;
    for (let j = 0; j < queue.length; j++)
      for (const n of neighbors(queue[j], w, a.length)) {
        if (a[n] >= 0 && !seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      }
  }
  return { count, groups, edges, colors: colors.size };
}
function aiPreview() {
  if (!aiResult) return;
  const settings = {
    alpha: true,
    smooth: true,
    clean: true,
    removeBG: $('aiCut').checked,
    tolerance: 8,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    limit: +$('aiCap').value,
  };
  const side = +$('aiSide').value,
    grid = convertPicture(aiResult, side, 1, 1, settings, new Set());
  const info = gridReport(grid);
  aiCandidate = { ...grid, ...info, settings, side };
  $('aiStats').replaceChildren(
    ...[
      grid.w + ' × ' + grid.h + ' 格',
      info.colors + ' 色',
      fmt(info.count) + ' 颗',
      info.groups + ' 个连通区域',
    ].map((t) => {
      let e = document.createElement('span');
      e.textContent = t;
      return e;
    }),
  );
  const notes = [];
  if (info.count === 0) notes.push('没有可用拼豆，请关闭清理底色或更换图片。');
  if (info.groups > 1) notes.push('图案分成多块，做挂件时请用画笔补齐连接处。');
  if (info.count === grid.values.length) notes.push('背景也占用了拼豆，可尝试清理底色。');
  else if (info.edges > Math.max(grid.w, grid.h) * 0.45) notes.push('主体贴近边缘，留意是否裁切。');
  $('aiWarning').textContent = notes.join(' ') || '图案连为一体。请对照五官和轮廓细节。';
  displayAiResult();
  aiControls();
}
function acceptAiPicture(pic, where) {
  aiResult = pic;
  aiGridView = true;
  $('aiViews').hidden = $('aiOptions').hidden = false;
  $('aiWaiting').hidden = true;
  $('aiCut').checked = false;
  aiPreview();
  aiNotice(where + '。可先调格数和色数，确认后替换当前图纸。', 'ok');
  $('redraw').querySelector('.aiBody').scrollTop = 0;
}
function chooseAiStyle(key) {
  aiStyle = key;
  const spec = redrawStyles[key];
  $('aiConsent').checked = false;
  $('aiSide').value = spec.side;
  $('aiCap').value = spec.cap;
  $('aiPrompt').value = redrawPrompt(key);
  all('#aiStyles button').forEach((b) => active(b, b.dataset.style === key));
  if (aiResult) {
    aiPreview();
    aiNotice('已切换下一次生成的风格和默认参数，当前重绘图片保持不变。');
  } else aiNotice(spec.detail + ' · ' + spec.side + ' 格 · ' + spec.cap + ' 色');
  aiControls();
}
const aiIcons = {
  portrait: 'M4 11a8 8 0 0 1 16 0v3a8 7 0 0 1-16 0zM4 11q7 0 9-6 2 5 7 5M9 13v1m6-1v1m-5 3q2 2 4 0',
  figure: 'M5 8a7 6 0 1 1 14 0A7 6 0 1 1 5 8M9 8v1m6-1v1M8 14l-3 4m11-4 3 4m-10-4-1 6h8l-1-6m-5 6v2m4-2v2',
  duo: 'M12 10a5 5 0 1 1-10 0 5 5 0 1 1 10 0m10 0a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 20q0-5 5-5t5 5q0-5 5-5t5 5M5 10v1m4-1v1m6-1v1m4-1v1',
};
for (const [key, spec] of Object.entries(redrawStyles)) {
  const b = document.createElement('button');
  b.dataset.style = key;
  b.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + aiIcons[key] + '"/></svg>' + spec.label;
  b.onclick = () => chooseAiStyle(key);
  $('aiStyles').append(b);
}
$('openRedraw').onclick = () => {
  if (stroke) return;
  ++seq;
  aiRound++;
  $('aiDetails').open = false;
  aiConfig = null;
  setReference(demo || gridSource ? null : flattened(source, 1280));
  chooseAiStyle(aiStyle);
  aiDialog.showModal();
  aiService();
};
$('aiUse').onclick = () => {
  setReference(flattened(source, 1280));
  aiNotice('使用当前取景，不含手动补豆或调色。');
};
$('aiSelect').onclick = () => $('aiInput').click();
$('aiBring').onclick = () => $('aiImport').click();
for (const id of ['aiInput', 'aiImport'])
  $(id).onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || aiJob) return;
    const round = ++aiRound;
    $('aiConsent').checked = false;
    aiControls();
    try {
      const ref = id === 'aiInput';
      const pic = await readAiImage(file, ref ? 1280 : 2048);
      if (round !== aiRound || !aiDialog.open || aiJob) return;
      if (ref) {
        setReference(pic);
        aiNotice('参考图已就绪，尚未上传。');
      } else acceptAiPicture(pic, '已在本机导入');
    } catch (err) {
      aiNotice(aiError[err.message] || aiError.image, 'error');
    }
  };
$('aiCopy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('aiPrompt').value);
    aiNotice('已复制当前风格提示词', 'ok');
  } catch {
    $('aiPrompt').focus();
    $('aiPrompt').select();
    aiNotice('已选中提示词，请使用系统复制。');
  }
};
for (const id of ['aiSide', 'aiCap', 'aiCut'])
  $(id).onchange = () => {
    aiGridView = true;
    aiPreview();
  };
all('#aiViews button').forEach(
  (b, i) =>
    (b.onclick = () => {
      aiGridView = i === 1;
      displayAiResult();
    }),
);

$('aiSave').onclick = () => {
  if (!aiResult) return;
  aiResult.toBlob((blob) => {
    if (!blob) return aiNotice('当前设备无法导出该图片。', 'error');
    const link = document.createElement('a');
    link.download = '豆绘-重绘素材.png';
    link.href = URL.createObjectURL(blob);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }, 'image/png');
};
$('aiConsent').onchange = aiControls;
function stopAi() {
  if (!aiJob) return;
  clearInterval(aiJob.timer);
  aiJob.controller.abort();
  aiJob = null;
  $('aiConsent').checked = false;
  aiControls();
  aiNotice('已停止等待。云端可能仍在运行或计费，请勿立即重复提交。', 'error');
}
$('aiStop').onclick = stopAi;
$('aiRun').onclick = async () => {
  if (aiJob || !aiConfig?.ready || !aiReference || !$('aiConsent').checked) return;
  const spec = redrawStyles[aiStyle];
  if (
    !confirm(
      '确认将左侧参考图和「' +
        spec.label +
        '」提示词发送给 OpenAI，调用 ' +
        aiConfig.model +
        ' 生成一张图片？本次 API 调用可能产生费用。',
    )
  )
    return;
  aiRound++;
  const job = { controller: new AbortController(), started: Date.now() };
  aiJob = job;
  $('aiConsent').checked = false;
  aiControls();
  const report = () =>
    aiNotice(
      '等待云端重绘 · ' + Math.floor((Date.now() - job.started) / 1000) + ' 秒。请勿刷新页面。',
      'busy',
    );
  report();
  job.timer = setInterval(report, 1000);
  try {
    const body = await new Promise((resolve) => aiReference.toBlob(resolve, 'image/png'));
    if (aiJob !== job) return;
    if (!body || body.size > 8 * 1024 * 1024) throw Error('size');
    const res = await fetch('/api/ai/redraw', {
      method: 'POST',
      signal: job.controller.signal,
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'Content-Type': 'image/png',
        'X-Douhui-Consent': 'edit-one-image',
        'X-Douhui-Style': aiStyle,
        'X-Douhui-Job': crypto.randomUUID(),
      },
      body,
    });
    if (!res.ok) throw Error((await res.json()).error);
    const result = await readAiImage(await res.blob(), 2048);
    if (aiJob === job) acceptAiPicture(result, '已收到云端重绘图');
  } catch (err) {
    if (aiJob === job) aiNotice(aiError[err.message] || aiError.network, 'error');
  } finally {
    clearInterval(job.timer);
    if (aiJob === job) {
      aiJob = null;
      aiControls();
    }
  }
};
function exitAi() {
  if (aiJob && !confirm('结束等待并关闭窗口？已提交的云端任务可能仍会计费。')) return;
  if (aiResult && !confirm('关闭后未保存的重绘结果将不再保留，当前图纸不变。继续关闭？')) return;
  stopAi();
  aiDialog.close();
}
$('aiExit').onclick = exitAi;
aiDialog.oncancel = (e) => {
  e.preventDefault();
  exitAi();
};
aiDialog.onclose = () => {
  ++aiRound;
  stopAi();
  aiReference = null;
  clearAiResult();
  drawStaged(aiInputCanvas, null);
  $('aiConsent').checked = false;
};
$('aiApply').onclick = () => {
  const d = aiCandidate;
  if (aiJob || !d?.count) return;
  if (
    !demo &&
    !confirm('应用为新作品将替换当前画布和最近草稿，原作品的编辑历史不会保留。请先保存需要的作品。继续？')
  )
    return;
  ++seq;
  // Keep the actual canvas so the accepted preview is reused pixel-for-pixel.
  img = aiResult;
  gridSource = false;
  demo = false;
  baseGrid = null;
  label = '豆绘-' + redrawStyles[aiStyle].label;
  past.length = future.length = 0;
  checks.clear();
  resetProgress();
  patches.clear();
  excluded.clear();
  mode = 1;
  side = d.side;
  preset = 1;
  custom = ![52, 104, 156].includes(side);
  rot = 0;
  mirrored = false;
  cropRect = null;
  part = -1;
  view = 1;
  sel = -1;
  tool = '';
  applyOptions(d.settings);
  $('len').value = side;
  W = d.w;
  H = d.h;
  cells = d.values.slice();
  source = sourceCrop();
  brush = cells.find((n) => n >= 0) ?? 0;
  aiDialog.close();
  mobile('studio');
  setupBoards();
  updateHelp();
  resetZoom();
  refresh();
  remember();
  say('已应用拼豆图纸，可继续手动补豆和导出');
};
