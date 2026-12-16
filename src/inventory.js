const stockKey = 'douhui:mard221:inventory:v1';
let onHand = {},
  packSize = 100;
function boundedQty(value, low = 0, high = 999999) {
  return clamp(Math.floor(Number(value) || 0), low, high);
}
try {
  const cached = JSON.parse(localStorage.getItem(stockKey));
  if (cached) {
    packSize = boundedQty(cached.bag, 1, 99999);
    for (const c of palette) onHand[c.code] = boundedQty(cached.quantities?.[c.code]);
  }
} catch {
  /* File URLs may be denied persistent storage. Keep manual entry available. */
}
function updateShortage() {
  const remaining = count(areaFor(-1)).filter(([id, n]) => (onHand[palette[id].code] || 0) < n).length;
  $('shortage').textContent = remaining ? '缺 ' + remaining + ' 色' : '已备足';
}
function calculatePurchase() {
  const result = [];
  let total = 0,
    bags = 0;
  const pack = boundedQty($('bag').value, 1, 99999);
  for (const row of $('stockRows').children) {
    const quantity = boundedQty(row.querySelector('input').value);
    const need = +row.dataset.required;
    const missing = Math.max(0, need - quantity),
      packs = Math.ceil(missing / pack);
    result.push([row.dataset.code, need, quantity, missing, pack, packs]);
    row.children[3].textContent = fmt(missing);
    row.children[4].textContent = packs + ' 包';
    row.classList.toggle('enough', !missing);
    total += missing;
    bags += packs;
  }
  $('stockSummary').textContent = '缺 ' + fmt(total) + ' 颗 · ' + fmt(bags) + ' 包';
  return result;
}
$('stock').onclick = () => {
  $('bag').value = packSize;
  const box = $('stockRows');
  box.replaceChildren();
  for (const [id, n] of count(areaFor(-1))) {
    const row = document.createElement('div'),
      { code, hex } = palette[id];
    row.className = 'stockRow';
    row.dataset.code = code;
    row.dataset.required = n;
    row.innerHTML =
      '<span class="row"><i style="background:' +
      hex +
      '"></i>' +
      code +
      '</span><span>' +
      fmt(n) +
      '</span><input type="number" min="0" max="999999" aria-label="' +
      code +
      ' 库存" placeholder="0"><span></span><span></span>';
    const input = row.querySelector('input');
    input.value = onHand[code] || '';
    input.onchange = () => {
      input.value = boundedQty(input.value);
    };
    box.append(row);
  }
  calculatePurchase();
  box.scrollTop = 0;
  $('inventory').showModal();
};
$('stockRows').oninput = $('bag').oninput = calculatePurchase;
$('bag').onchange = () => {
  $('bag').value = boundedQty($('bag').value, 1, 99999);
};
$('saveStock').onclick = () => {
  packSize = boundedQty($('bag').value, 1, 99999);
  for (const [code, , n] of calculatePurchase()) onHand[code] = n;
  $('inventory').close();
  updateShortage();
  try {
    localStorage.setItem(stockKey, JSON.stringify({ bag: packSize, quantities: onHand }));
    say('已在本机保存库存');
  } catch {
    say('当前环境无法持久保存，库存仅本页有效');
  }
};
$('buyList').onclick = () => {
  const text = [
    'MARD 色号,整图用量,库存颗数,缺少颗数,每包颗数,采购包数',
    ...calculatePurchase().map((row) => row.join(',')),
  ].join('\r\n');
  save(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }), '整图采购.csv');
};
