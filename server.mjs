// Optional loopback adapter. No package installation, uploads folder, or persistent task log.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { redrawPrompt, redrawStyles } from './src/presets.js';
const local = fileURLToPath(new URL('.env.local', import.meta.url));
if (existsSync(local)) process.loadEnvFile(local);
const key = process.env.OPENAI_API_KEY?.trim();
const model = process.env.DOUHUI_IMAGE_MODEL?.trim() || 'gpt-image-2.5-flare';
const port = Number(process.env.DOUHUI_PORT || 3977);
const host = '127.0.0.1:' + port,
  origin = 'http://' + host;
const html = readFileSync(new URL('index.html', import.meta.url), 'utf8').replace(
  "connect-src 'none'",
  "connect-src 'self'",
);
const cap = 8 * 1024 * 1024;
let busy = false;
const signatures = new Map();
async function readImage(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > cap) throw Error('size');
    chunks.push(chunk);
  }
  const image = Buffer.concat(chunks);
  if (size < 32 || image.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw Error('image');
  const w = image.readUInt32BE(16),
    h = image.readUInt32BE(20);
  if (!w || !h || w > 1280 || h > 1280) throw Error('image');
  return image;
}
function send(res, status, msg) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(msg));
}
async function processEdit(req, res) {
  const style = req.headers['x-douhui-style'],
    job = req.headers['x-douhui-job'];
  if (
    req.headers.origin !== origin ||
    req.headers['x-douhui-consent'] !== 'edit-one-image' ||
    req.headers['content-type'] !== 'image/png'
  )
    return send(res, 403, { error: 'origin' });
  if (
    typeof style !== 'string' ||
    !Object.hasOwn(redrawStyles, style) ||
    !/^[-a-f0-9]{36}$/i.test(job || '')
  )
    return send(res, 400, { error: 'format' });
  if (!key) return send(res, 503, { error: 'configuration' });
  if (busy) return send(res, 409, { error: 'busy' });
  if (+req.headers['content-length'] > cap) return send(res, 413, { error: 'size' });
  for (const [id, time] of signatures) if (Date.now() - time > 3600000) signatures.delete(id);
  if (signatures.has(job)) return send(res, 409, { error: 'duplicate' });
  busy = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 210000);
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });
  try {
    let image;
    try {
      image = await readImage(req);
    } catch (e) {
      return send(res, 400, { error: e.message === 'size' ? 'size' : 'image' });
    }
    if (controller.signal.aborted) return;
    signatures.set(job, Date.now());
    const form = new FormData();
    form.set('model', model);
    form.set('prompt', redrawPrompt(style));
    form.set('size', '1024x1024');
    form.set('output_format', 'png');
    form.set('background', 'transparent');
    form.set('n', '1');
    form.append('image[]', new Blob([image], { type: 'image/png' }), 'reference.png');
    const reply = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      body: form,
      redirect: 'error',
      signal: controller.signal,
    });
    if (!reply.ok) {
      const reason =
        {
          400: 'unsupported',
          401: 'auth',
          402: 'limit',
          403: 'access',
          404: 'model',
          413: 'size',
          429: 'limit',
        }[reply.status] || 'upstream';
      await reply.body?.cancel();
      return send(res, 502, { error: reason });
    }
    const data = await reply.json(),
      value = data?.data?.[0]?.b64_json;
    if (typeof value !== 'string' || value.length > 32 * 1024 * 1024)
      return send(res, 502, { error: 'response' });
    const out = Buffer.from(value, 'base64');
    if (out.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a')
      return send(res, 502, { error: 'response' });
    res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': out.length });
    res.end(out);
  } catch {
    send(res, 502, { error: controller.signal.aborted ? 'timeout' : 'network' });
  } finally {
    clearTimeout(timeout);
    busy = false;
  }
}
const app = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (req.headers.host !== host || (req.headers['sec-fetch-site'] === 'cross-site' && req.method !== 'GET'))
    return send(res, 403, { error: 'origin' });
  if (req.method === 'GET' && ['/', '/index.html'].includes(req.url)) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(html);
  }
  if (req.method === 'GET' && req.url === '/api/ai/status')
    return send(res, 200, { ready: Boolean(key), model, version: 1 });
  if (req.method === 'POST' && req.url === '/api/ai/redraw')
    return processEdit(req, res).catch(() => send(res, 500, { error: 'internal' }));
  send(res, 404, { error: 'unknown' });
});
app.on('error', () => {
  console.error('豆绘服务无法启动，请检查本机端口设置。');
  process.exitCode = 1;
});
app.listen(port, '127.0.0.1', () => {
  console.log('豆绘工作台  ' + origin);
  console.log(
    key
      ? '已读取本机配置，按页面按钮并确认后才发起单次计费请求。'
      : '未配置 OPENAI_API_KEY，仍可使用普通制图与本地导入。',
  );
});
