import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = (p) =>
  fs
    .readFileSync('src/' + p, 'utf8')
    .replaceAll('\r\n', '\n')
    .trimEnd();
const modules = [
  'base',
  'engine',
  'generate',
  'render',
  'history',
  'storage',
  'editor',
  'dialogs',
  'export',
  'inventory',
  'guide',
  'share',
  'package',
  'presets',
  'redraw',
  'events',
];
const js = modules.map((n) => '// ' + n + '\n' + read(n + '.js').replace(/^export /gm, '')).join('\n\n');
const source = "'use strict';\n" + js;
const html =
  read('layout.html')
    .replace('/*CSS*/', () => [read('style.css'), read('guide.css'), read('redraw.css')].join('\n'))
    .replace('<!--REDRAW-->', () => read('redraw.html'))
    .replace('<!--GUIDE-->', () => read('guide.html'))
    .replace('/*JS*/', () => source) + '\n';
fs.writeFileSync('index.html', html);
