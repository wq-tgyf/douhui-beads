/*
MARD 221 · https://github.com/HansBug/pindou-color-data/tree/main/mard-221-github
MIT License

Copyright (c) 2026 HansBug

Permission is hereby granted, free of charge, to any person obtaining a copy
of this data and associated documentation files (the "Data"), to deal
in the Data without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Data, and to permit persons to whom the Data is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Data.

THE DATA IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE DATA OR THE USE OR OTHER DEALINGS IN THE
DATA.
*/
// Euclidean distances in Oklab, with a small bias toward value contrast.
function lab(r, g, b) {
  const lin = (x) => (x <= 10.314 ? x / 3294.6 : ((x / 255 + 0.055) / 1.055) ** 2.4);
  r = lin(r);
  g = lin(g);
  b = lin(b);
  const l = Math.cbrt(0.41222147 * r + 0.53633254 * g + 0.05144599 * b),
    m = Math.cbrt(0.2119035 * r + 0.68069955 * g + 0.10739696 * b),
    s = Math.cbrt(0.08830246 * r + 0.28171884 * g + 0.6299787 * b);
  return [
    1.08 * (0.21045426 * l + 0.79361779 * m - 0.00407205 * s),
    1.9779985 * l - 2.4285922 * m + 0.4505937 * s,
    0.025904 * l + 0.78277177 * m - 0.80867577 * s,
  ];
}
const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const palette = Object.entries({
  A1: '#FAF5CD',
  A2: '#FCFED6',
  A3: '#FCFF92',
  A4: '#F7EC5C',
  A5: '#FFE44B',
  A6: '#FDA951',
  A7: '#FA8C4F',
  A8: '#F9E045',
  A9: '#F99C5F',
  A10: '#F47E36',
  A11: '#FEDB99',
  A12: '#FDA276',
  A13: '#FEC667',
  A14: '#F85842',
  A15: '#FBF65E',
  A16: '#FEFF97',
  A17: '#FDE173',
  A18: '#FCBF80',
  A19: '#FD7E77',
  A20: '#F9D66E',
  A21: '#FAE393',
  A22: '#EDF878',
  A23: '#E1C9BD',
  A24: '#F3F6A9',
  A25: '#FFD785',
  A26: '#FEC832',
  B1: '#DFF139',
  B2: '#64F343',
  B3: '#9FF685',
  B4: '#5FDF34',
  B5: '#39E158',
  B6: '#64E0A4',
  B7: '#3FAE7C',
  B8: '#1D9E54',
  B9: '#2A5037',
  B10: '#9AD1BA',
  B11: '#627032',
  B12: '#1A6E3D',
  B13: '#C8E87D',
  B14: '#ACE84C',
  B15: '#305335',
  B16: '#C0ED9C',
  B17: '#9EB33E',
  B18: '#E6ED4F',
  B19: '#26B78E',
  B20: '#CAEDCF',
  B21: '#176268',
  B22: '#0A4241',
  B23: '#343B1A',
  B24: '#E8FAA6',
  B25: '#4E846D',
  B26: '#907C35',
  B27: '#D0E0AF',
  B28: '#9EE5BB',
  B29: '#C6DF5F',
  B30: '#E3FBB1',
  B31: '#B2E694',
  B32: '#92AD60',
  C1: '#E8FFE7',
  C2: '#ABF8FE',
  C3: '#9EE0F8',
  C4: '#44CDFB',
  C5: '#06ABE3',
  C6: '#54A7E9',
  C7: '#3977CC',
  C8: '#0F52BD',
  C9: '#3349C3',
  C10: '#3DBBE3',
  C11: '#2ADED3',
  C12: '#1E334E',
  C13: '#CDE7FE',
  C14: '#D6FDFC',
  C15: '#21C5C4',
  C16: '#1858A2',
  C17: '#02D1F3',
  C18: '#213244',
  C19: '#188690',
  C20: '#1A70A9',
  C21: '#BEDDFC',
  C22: '#6BB1BB',
  C23: '#C8E2F9',
  C24: '#7EC5F9',
  C25: '#A9E8E0',
  C26: '#42ADD1',
  C27: '#D0DEEF',
  C28: '#BDCEED',
  C29: '#364A89',
  D1: '#ACB7EF',
  D2: '#868DD3',
  D3: '#3653AF',
  D4: '#162C7E',
  D5: '#B34EC6',
  D6: '#B37BDC',
  D7: '#8758A9',
  D8: '#E3D2FE',
  D9: '#D6BAF5',
  D10: '#301A49',
  D11: '#BCBAE2',
  D12: '#DC99CE',
  D13: '#B5038F',
  D14: '#882893',
  D15: '#2F1E8E',
  D16: '#E2E4F0',
  D17: '#C7D3F9',
  D18: '#9A64B8',
  D19: '#D8C2D9',
  D20: '#9C34AD',
  D21: '#940595',
  D22: '#383995',
  D23: '#FADBF8',
  D24: '#768AE1',
  D25: '#4950C2',
  D26: '#D6C6EB',
  E1: '#F6D4CB',
  E2: '#FCC1DD',
  E3: '#F6BDE8',
  E4: '#E9639E',
  E5: '#F1559F',
  E6: '#EC4072',
  E7: '#C63674',
  E8: '#FDDBE9',
  E9: '#E575C7',
  E10: '#D33997',
  E11: '#F7DAD4',
  E12: '#F893BF',
  E13: '#B5026A',
  E14: '#FAD4BF',
  E15: '#F5C9CA',
  E16: '#FBF4EC',
  E17: '#F7E3EC',
  E18: '#FBCBDB',
  E19: '#F6BBD1',
  E20: '#D7C6CE',
  E21: '#C09DA4',
  E22: '#B58B9F',
  E23: '#937D8A',
  E24: '#DEBEE5',
  F1: '#FF9280',
  F2: '#F73D48',
  F3: '#EF4D3E',
  F4: '#F92B40',
  F5: '#E30328',
  F6: '#913635',
  F7: '#911932',
  F8: '#BB0126',
  F9: '#E0677A',
  F10: '#874628',
  F11: '#6F321D',
  F12: '#F8516D',
  F13: '#F45C45',
  F14: '#FCADB2',
  F15: '#D50527',
  F16: '#F8C0A9',
  F17: '#E89B7D',
  F18: '#D07E4A',
  F19: '#BE454A',
  F20: '#C69495',
  F21: '#F2BBC6',
  F22: '#F7C3D0',
  F23: '#EC806D',
  F24: '#E09DAF',
  F25: '#E84854',
  G1: '#FFE4D3',
  G2: '#FCC6AC',
  G3: '#F1C4A5',
  G4: '#DCB387',
  G5: '#E7B34E',
  G6: '#F3A014',
  G7: '#98503A',
  G8: '#4B2B1C',
  G9: '#E4B685',
  G10: '#DA8C42',
  G11: '#DAC898',
  G12: '#FEC993',
  G13: '#B2714B',
  G14: '#8B684C',
  G15: '#FCF9E0',
  G16: '#F2D8C1',
  G17: '#79544E',
  G18: '#FFE4D6',
  G19: '#DD7D41',
  G20: '#A5452F',
  G21: '#B38561',
  H1: '#FBFBFB',
  H2: '#FFFFFF',
  H3: '#B4B4B4',
  H4: '#878787',
  H5: '#464648',
  H6: '#2C2C2C',
  H7: '#010101',
  H8: '#E7D6DC',
  H9: '#EFEDEE',
  H10: '#ECEAEB',
  H11: '#CDCDCD',
  H12: '#FDF6EE',
  H13: '#F4EFD1',
  H14: '#CED7D4',
  H15: '#98A6A6',
  H16: '#1B1213',
  H17: '#F0EEEF',
  H18: '#FCFFF8',
  H19: '#F2EEE5',
  H20: '#96A09F',
  H21: '#FFFBE1',
  H22: '#CACADA',
  H23: '#9B9C94',
  M1: '#BBC6B6',
  M2: '#909994',
  M3: '#697E80',
  M4: '#E0D4BC',
  M5: '#D0CBAE',
  M6: '#B0AA86',
  M7: '#B0A796',
  M8: '#AE8082',
  M9: '#A88764',
  M10: '#C6B2BB',
  M11: '#9D7693',
  M12: '#644B51',
  M13: '#C79266',
  M14: '#C37463',
  M15: '#747D7A',
})
  .filter(([k]) => k !== 'H1')
  .map(([code, hex]) => {
    const rgb = hex
        .slice(1)
        .match(/../g)
        .map((s) => parseInt(s, 16)),
      v = lab(...rgb);
    return { code, hex, v, ink: v[0] > 0.72 ? '#16151a' : '#fff' };
  });
const nearest = (v, ids) => {
  let best = -1,
    d = Infinity;
  for (let i of ids) {
    const n = dist(v, palette[i].v);
    if (n < d) {
      best = i;
      d = n;
    }
  }
  return best;
};
const ids = palette.map((_, i) => i),
  D = palette.map((a) => palette.map((b) => dist(a.v, b.v)));
function reduceColors(samples, cap, allowed = ids) {
  const counts = new Map(),
    memo = new Map();
  for (const s of samples)
    if (s) {
      let n = memo.get(s.key);
      if (n === undefined) {
        n = nearest(s.v, allowed);
        memo.set(s.key, n);
      }
      counts.set(n, 1 + (counts.get(n) || 0));
    }
  const group = Array.from(counts.keys()).sort((a, b) => counts.get(b) - counts.get(a));
  if (group.length <= cap) return samples.map((s) => (s ? memo.get(s.key) : -1));
  if (!group.length) return samples.map(() => -1);
  // Greedy weighted medoids preserve rare, strongly contrasting details.
  const selected = [group[0]],
    cost = group.map((i) => D[i][group[0]]);
  while (selected.length < Math.min(cap, group.length)) {
    let win = -1,
      score = -1;
    for (let i of group)
      if (!selected.includes(i)) {
        let gain = 0;
        for (let j = 0; j < group.length; j++) {
          const k = group[j];
          gain += Math.max(0, cost[j] - D[k][i]) * counts.get(k) ** 0.68;
        }
        if (gain > score) {
          win = i;
          score = gain;
        }
      }
    selected.push(win);
    group.forEach((k, j) => (cost[j] = Math.min(cost[j], D[k][win])));
  }
  return samples.map((s) => (s ? nearest(s.v, selected) : -1));
}
export function trim(grid, w) {
  const seen = new Uint8Array(grid.length);
  let biggest = 0,
    groups = [];
  for (let i = 0; i < grid.length; i++)
    if (!seen[i] && grid[i] >= 0) {
      let q = [i];
      seen[i] = 1;
      for (let j = 0; j < q.length; j++) {
        let k = q[j];
        for (let n of [k - w, k + w, k % w ? k - 1 : -1, k % w < w - 1 ? k + 1 : -1])
          if (grid[n] >= 0 && !seen[n]) {
            seen[n] = 1;
            q.push(n);
          }
      }
      biggest = Math.max(biggest, q.length);
      if (q.length <= 3) groups.push(q);
    }
  for (let q of groups) if (q.length < biggest) q.forEach((i) => (grid[i] = -1));
}

// Four-connected walks never step from the right edge to the next line.
export function neighbors(i, w, n) {
  const result = [];
  if (i >= w) result.push(i - w);
  if (i + w < n) result.push(i + w);
  if (i % w) result.push(i - 1);
  if (i % w !== w - 1) result.push(i + 1);
  return result;
}
export function flood(grid, width, start, accept) {
  const q = [start],
    seen = new Set(q);
  for (let k = 0; k < q.length; k++) {
    for (const n of neighbors(q[k], width, grid.length))
      if (!seen.has(n) && accept(n)) {
        seen.add(n);
        q.push(n);
      }
  }
  return q;
}
export function transformGrid(a, w, rotate) {
  const h = a.length / w,
    b = new Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const x = i % w,
      y = Math.floor(i / w);
    b[rotate ? x * h + h - y - 1 : y * w + w - x - 1] = a[i];
  }
  return b;
}
// Estimate a flat backdrop from border samples. Only remove matching pixels
// connected to the outer edge. A white hole inside an outline is preserved.
export function stripEdge(samples, w, tol) {
  const edge = [];
  let blank = 0;
  for (let i = 0; i < samples.length; i++)
    if (!Math.floor(i / w) || i >= samples.length - w || i % w === 0 || i % w === w - 1) {
      if (samples[i]) edge.push(i);
      else blank++;
    }
  if (!edge.length || blank > edge.length) return 0;
  let best = 0,
    base;
  for (let j = 0; j < edge.length; j += Math.max(1, Math.floor(edge.length / 36))) {
    let v = samples[edge[j]].v,
      n = 0;
    for (let i of edge) if (dist(v, samples[i].v) <= tol * tol) n++;
    if (n > best) {
      best = n;
      base = v;
    }
  }
  if (best < edge.length * 0.28) return 0;
  const q = [],
    mark = (i) => {
      if (samples[i] && dist(base, samples[i].v) <= tol * tol) {
        samples[i] = null;
        q.push(i);
      }
    };
  edge.forEach(mark);
  for (let k = 0; k < q.length; k++) neighbors(q[k], w, samples.length).forEach(mark);
  return q.length;
}
export function smoothGrid(grid, w, level) {
  // Vote on a copy so reversing the scan cannot change the result. Leave sharp
  // contrast, holes and narrow continuous strokes intact.
  let out = grid.slice();
  for (let pass = 0; pass < level; pass++) {
    const a = out;
    out = a.slice();
    for (let i = 0; i < a.length; i++) {
      let cur = a[i];
      if (cur < 0) continue;
      const adj = neighbors(i, w, a.length);
      let support = adj.filter((k) => a[k] === cur).length;
      if (support >= (level === 1 ? 1 : 2)) continue;
      const votes = new Map();
      for (let d = -1; d <= 1; d++)
        for (let b = -1; b <= 1; b++) {
          const j = i + d * w + b;
          if (i === j || (i % w) + b < 0 || (i % w) + b >= w || !(a[j] >= 0)) continue;
          votes.set(a[j], (votes.get(a[j]) || 0) + 1);
        }
      let winner = cur,
        max = level === 1 ? 3 : 2;
      for (let [id, num] of votes)
        if (num > max && D[cur][id] < (level === 1 ? 0.135 : 0.2) ** 2 && adj.some((n) => a[n] === id)) {
          winner = id;
          max = num;
        }
      out[i] = winner;
    }
  }
  return out;
}
export function tally(grid, w, r) {
  let m = new Map();
  if (r)
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        const id = grid[y * w + x];
        if (id >= 0) m.set(id, (m.get(id) || 0) + 1);
      }
  return m;
}
