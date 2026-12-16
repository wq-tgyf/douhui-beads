const $ = (id) => document.getElementById(id),
  all = (s) => Array.from(document.querySelectorAll(s));
const icons = {
  lock: 'M6 10h12q2 0 2 2v8H4v-8q0-2 2-2M8 10V7a4 4 0 0 1 8 0v3M12 14v2',
  printer: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',
  image: 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h.1',
  down: 'm6 9 6 6 6-6',
  grid: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18m6-18v18',
  bead: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  list: 'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.1',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  rotate: 'M4 6v6h6M4 12a8 8 0 1 1 3 6',
  mirror: 'M12 3v18M8 5v14H2zM16 5v14h6z',
  crop: 'M6 2v16h16M2 6h16v16',
  undo: 'M9 5 4 10l5 5M4 10h11a5 5 0 0 1 0 10h-4',
  pen: 'm4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  erase: 'M9 20l-6-6L14 3l7 7-10 10H9zm-2-10 7 7m-4 3h11',
  fit: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  settings: 'M3 7h3m4 0h11M3 17h11m4 0h3M6 5h4v4H6zm8 10h4v4h-4z',
};

Object.assign(icons, {
  redo: 'M15 5l5 5-5 5m5-5H9a5 5 0 0 0 0 10h4',
  fill: 'm4 12 8-8 8 8H4l7 7q1 1 2 0l7-7M6 2l8 8m6 6q-4 5 0 5t0-5',
  pick: 'm14 5 5 5m-4-4 3-3a2 2 0 0 1 3 3l-3 3m-4-1L4 18l-1 3 4-1L17 10',
  swap: 'M3 7h17l-4-4M21 17H4l4 4',
  folder: 'M3 5h6l2 2h10v12H3zM3 10h18',
  move: 'M3 12h18M12 3v18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3',
  wand: 'm4 20 12-12 2 2-12 12zM14 3h6m-3-3v6M4 8h6M7 5v6m9 6h6m-3-3v6',
  box: 'M3 6V3h3M10 3h4M18 3h3v3m0 4v4m0 4v3h-3m-4 0h-4m-4 0H3v-3m0-4v-4',
});
all('[data-icon]').forEach((e) => {
  e.insertAdjacentHTML(
    'afterbegin',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[e.dataset.icon] + '"/></svg>',
  );
  if (e.title) e.setAttribute('aria-label', e.title);
});
const clamp = (x, l, h) => Math.min(h, Math.max(l, x)),
  fmt = (n) => n.toLocaleString('en-US');
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
let toastTimer;
function say(t) {
  $('toast').hidden = false;
  $('toast').textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2500);
}
// Original sample built on an integer grid. No user images are bundled.
function kitten() {
  const c = canvas(52, 52),
    g = c.getContext('2d'),
    dark = '#492d32',
    orange = '#ff9b42',
    rust = '#cf582d',
    cream = '#fff1d3',
    green = '#258578';
  const rect = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const dot = (x, y, col) => rect(x, y, 1, 1, col);
  const oval = (x, y, a, b, col) => {
    for (let j = -b; j <= b; j++) {
      const k = Math.round(a * Math.sqrt(1 - (j / b) ** 2));
      rect(x - k, y + j, 2 * k + 1, 1, col);
    }
  };
  function poly(col, ...v) {
    for (let y = 0; y < 52; y++)
      for (let x = 0; x < 52; x++) {
        let yes = false;
        for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) {
          if (
            v[i + 1] > y != v[j + 1] > y &&
            x < ((v[j] - v[i]) * (y - v[i + 1])) / (v[j + 1] - v[i + 1]) + v[i]
          )
            yes = !yes;
        }
        if (yes) dot(x, y, col);
      }
  }
  for (let t = 0; t < 2; t++) {
    g.save();
    if (t) {
      g.translate(52, 0);
      g.scale(-1, 1);
    }
    poly(dark, 5, 24, 7, 6, 9, 4, 12, 4, 24, 15, 18, 24);
    poly(orange, 7, 23, 9, 6, 12, 6, 23, 17);
    poly(rust, 10, 18, 11, 9, 18, 15);
    poly('#ffaba1', 11, 18, 12, 11, 17, 16);
    g.restore();
  }
  oval(26, 26, 21, 16, dark);
  rect(4, 24, 45, 7, dark);
  oval(26, 26, 19, 14, orange);
  rect(6, 24, 41, 7, orange);
  for (let x of [20, 26, 32]) {
    let y = x === 26 ? 12 : 13;
    rect(x - 1, y, 3, 4, rust);
    rect(x, y + 4, 2, x === 26 ? 3 : 1, rust);
  }
  for (let x of [6, 42]) {
    rect(x, 24, 5, 2, rust);
    rect(x, 28, 4, 2, rust);
  }
  oval(26, 34, 15, 6, cream);
  oval(26, 30, 7, 5, cream);
  oval(26, 27, 3, 4, cream);
  for (let x of [17, 35]) {
    oval(x, 26, 3, 4, dark);
    rect(x - 1, 23, 2, 2, '#ffffff');
    dot(x + 1, 28, '#eb9e56');
    rect(x - 1, 19, 3, 1, dark);
    oval(x + (x < 26 ? -3 : 3), 31, 3, 1, '#ff8877');
  }
  rect(24, 29, 5, 1, dark);
  rect(25, 30, 3, 1, dark);
  dot(26, 31, dark);
  for (let x of [22, 26, 30]) dot(x, 32, dark);
  rect(23, 33, 3, 1, dark);
  rect(27, 33, 3, 1, dark);
  for (let x of [2, 42]) {
    rect(x, 30, 8, 1, dark);
    rect(x + 1, 34, 6, 1, dark);
  }
  poly(dark, 12, 37, 26, 40, 41, 37, 40, 43, 28, 49, 24, 49, 12, 43);
  poly(green, 14, 39, 26, 42, 39, 39, 38, 42, 27, 47, 25, 47, 14, 42);
  rect(23, 43, 6, 1, '#82ceb0');
  rect(25, 44, 2, 1, cream);
  const petal = '#fffbed';
  for (let [x, y] of [
    [39, 34],
    [43, 37],
    [42, 41],
    [37, 41],
    [35, 37],
  ])
    oval(x, y, 3, 3, dark);
  for (let [x, y] of [
    [39, 34],
    [43, 37],
    [42, 41],
    [37, 41],
    [35, 37],
  ])
    oval(x, y, 2, 2, petal);
  oval(39, 38, 3, 3, '#ffbc39');
  return c;
}
