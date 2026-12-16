// Local, uncompressed ZIP. PNG data is already compressed. No network libraries.
const zipCrc = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n >>> 0;
});
function zipFiles(files) {
  const chunks = [],
    directory = [],
    utf8 = new TextEncoder(),
    now = new Date();
  const day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  let offset = 0,
    tableSize = 0;
  for (const [name, bytes] of files) {
    let crc = 0xffffffff;
    for (const n of bytes) crc = (crc >>> 8) ^ zipCrc[(crc ^ n) & 255];
    const filename = utf8.encode(name);
    function header(central) {
      const start = central ? 46 : 30,
        p = central ? 6 : 4,
        out = new Uint8Array(start + filename.length),
        d = new DataView(out.buffer);
      d.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
      if (central) {
        d.setUint16(4, 20, true);
        d.setUint32(42, offset, true);
      }
      d.setUint16(p, 20, true);
      d.setUint16(p + 2, 0x800, true);
      d.setUint16(p + 6, time, true);
      d.setUint16(p + 8, day, true);
      d.setUint32(p + 10, crc ^ 0xffffffff, true);
      d.setUint32(p + 14, bytes.length, true);
      d.setUint32(p + 18, bytes.length, true);
      d.setUint16(p + 22, filename.length, true);
      out.set(filename, start);
      return out;
    }
    const local = header(false),
      entry = header(true);
    chunks.push(local, bytes);
    directory.push(entry);
    offset += local.length + bytes.length;
    tableSize += entry.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, tableSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...directory, end.buffer], { type: 'application/zip' });
}
function zipPng(c) {
  return new Promise((resolve, reject) =>
    c.toBlob((blob) => {
      c.width = c.height = 1;
      if (blob) blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject);
      else reject(Error('PNG unavailable'));
    }, 'image/png'),
  );
}
$('bundle').onclick = async () => {
  const button = $('bundle');
  if (button.disabled) return;
  button.disabled = true;
  const original = cells,
    oldMirror = mirrored,
    full = areaFor(-1),
    pack = [],
    savedTitle = label;
  const filename =
    savedTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 45) + '-' + W + 'x' + H + '-整图套装.zip';
  try {
    say('正在打包正向、镜像、预览和用豆清单…');
    const records = count(full);
    const csv = [
      'MARD 色号,颜色 HEX,所需颗数',
      ...records.map(([id, n]) => [palette[id].code, palette[id].hex, n].join(',')),
    ];
    pack.push(['用豆清单.csv', new TextEncoder().encode('\ufeff' + csv.join('\r\n'))]);
    try {
      for (const flip of [false, true]) {
        cells = oldMirror === flip ? original : transformGrid(original, W, false);
        mirrored = flip;
        pack.push([flip ? '镜像图纸.png' : '正向图纸.png', zipPng(sheet(full, -1))]);
        if (!flip) {
          const size = Math.ceil(1800 / Math.max(W, H)),
            out = canvas(W * size, H * size);
          paint(out.getContext('2d'), full, size, 1);
          pack.push(['正向预览.png', zipPng(out)]);
        }
      }
    } finally {
      cells = original;
      mirrored = oldMirror;
    }
    const payload = await Promise.all(pack.map(async ([name, p]) => [name, await p]));
    const a = document.createElement('a');
    a.download = filename;
    a.href = URL.createObjectURL(zipFiles(payload));
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    say('已生成整图套装，内含 4 个文件');
  } catch {
    say('无法打包，请尝试单独保存图片');
  } finally {
    button.disabled = false;
  }
};
