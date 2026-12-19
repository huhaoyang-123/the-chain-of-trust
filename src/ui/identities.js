import { SHIP } from '../simulation/trade.js';
import { button, element, image } from './noticeboard.js';
import { chartGuide } from './chart-guide.js';

const signed = value => value > 0 ? `+${value}` : String(value).replace('-', '−');
const showNumber = value => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value);

export function identityScene(scene, character, trade) {
  const stage = element('div', '', 'notice-stage identity-stage');
  stage.dataset.scene = scene;
  const backdrops = { trade: 'summer', departure: 'summer', 'river-glance': 'river' };
  const backdrop = backdrops[scene] ?? scene;
  stage.append(image(backdrop, 'notice-scenery', 'three'));
  if (character) {
    const id = typeof character === 'string' ? character : character.id;
    const portrait = image(id, 'notice-character', id === 'elder' ? 'one' : 'three');
    portrait.dataset.character = id;
    stage.append(portrait);
  }
  if (scene === 'trade') {
    stage.append(image('player', 'notice-player', 'one'));
    const revealed = trade && !trade.declined;
    const playerItem = revealed ? (trade.playerMove === SHIP ? 'goods' : 'stone') : 'bundle';
    const otherItem = revealed ? character.cargo : 'bundle';
    stage.append(image(playerItem, 'notice-parcel left', 'one'));
    stage.append(image(otherItem, 'notice-parcel right', ['straw-shoes', 'embroidery'].includes(otherItem) ? 'three' : 'one'));
    if (revealed) stage.dataset.revealed = '';
    if (trade?.declined) stage.dataset.declined = '';
  }
  return stage;
}

export function nameCard(person, outcome) {
  const aside = element('aside', '', 'public-board blank-page');
  aside.setAttribute('aria-label', '封印牌上的记录');
  aside.append(element('h3', '封印牌'), element('p', person.name, 'name-entry'));
  const marks = element('div', '', 'blank-marks');
  if (!outcome || outcome.declined) {
    const square = element('span', '', 'blank-square');
    square.setAttribute('aria-hidden', 'true');
    marks.append(square, element('span', '空白 · 没有交易记录'));
  } else {
    const shipped = outcome.otherMove === SHIP;
    const mark = element('span', shipped ? '◆' : '■', 'board-mark');
    mark.dataset.move = outcome.otherMove;
    marks.append(mark, element('span', shipped ? '绿格 · 已发货' : '红格 · 发了石头'));
  }
  aside.append(marks);
  if (outcome && !outcome.declined && ['sun-er', 'new-hat'].includes(person.id)) {
    aside.append(element('p', '旧名仍留在牌上。换一个名字，牌上就又是空白。', 'board-key'));
  }
  return aside;
}

export function totals(run) {
  return {
    admitted: run.seasons.reduce((sum, season) => sum + season.admitted, 0),
    blocked: run.seasons.reduce((sum, season) => sum + season.blocked, 0),
    attempts: run.seasons.reduce((sum, season) => sum + season.attempts, 0),
    captured: run.seasons.reduce((sum, season) => sum + season.captured, 0),
    compensated: run.seasons.reduce((sum, season) => sum + season.compensated, 0),
  };
}

function measure(label, value) {
  const pair = element('div');
  pair.append(element('dt', label), element('dd', String(value)));
  return pair;
}

export function coldLedger(run, through) {
  const grid = element('div', '', 'cold-grid');
  for (const season of run.seasons.slice(0, through)) {
    const card = element('section', '', 'cold-quarter');
    card.append(element('h3', `第 ${season.quarter} 季`));
    const stats = element('dl', '', 'chapter-metrics');
    stats.append(measure('新人进场', season.admitted), measure('新人被拒', season.blocked), measure('换名行骗', season.attempts));
    card.append(stats);
    grid.append(card);
  }
  return grid;
}

function drawWealth(plot, results, deposit) {
  const width = plot.clientWidth;
  if (!width) return;
  const scale = window.devicePixelRatio || 1;
  plot.width = Math.round(width * scale);
  plot.height = Math.round(152 * scale);
  const ctx = plot.getContext('2d');
  ctx.scale(scale, scale);
  const largest = Math.ceil(Math.max(...results.map(point => point.totalWealth)) / 100) * 100;
  const smallest = Math.floor(results[0].openingCapital / 100) * 100;
  const span = largest - smallest;
  const left = 39;
  const right = width - 13;
  const x = index => left + (right - left) * (index / (results.length - 1));
  const y = wealth => 115 - (wealth - smallest) * 96 / span;
  ctx.font = '12px system-ui, sans-serif';
  for (let i = 0; i < 3; i += 1) {
    const mark = smallest + i * span / 2;
    ctx.strokeStyle = '#b1ad97';
    ctx.beginPath();
    ctx.moveTo(left - 3, y(mark));
    ctx.lineTo(right, y(mark));
    ctx.stroke();
    ctx.fillStyle = '#525b53';
    ctx.fillText(String(mark), 1, y(mark) + 4);
  }

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#526e5e';
  ctx.beginPath();
  results.forEach((point, index) => {
    if (index === 0) ctx.moveTo(x(index), y(point.totalWealth));
    else ctx.lineTo(x(index), y(point.totalWealth));
  });
  ctx.stroke();
  for (const [index, point] of results.entries()) {
    const selected = index === deposit;
    ctx.fillStyle = selected ? '#a16a33' : '#526e5e';
    ctx.beginPath();
    ctx.arc(x(index), y(point.totalWealth), selected ? 5 : 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(String(index), x(index) - (index === 10 ? 7 : 3), 135);
  }
}

function sweepTable(results, selected) {
  const details = element('details', '', 'season-data');
  details.append(element('summary', '查看各档数据'));
  const table = element('table', '', 'deposit-table');
  const headers = element('tr');
  for (const text of ['押金', '总财富', '进场新人', '换名行骗']) {
    const th = element('th', text);
    th.scope = 'col';
    headers.append(th);
  }
  const head = element('thead');
  head.append(headers);
  const body = element('tbody');
  for (const [index, result] of results.entries()) {
    const row = element('tr');
    if (index === selected) row.dataset.selected = '';
    const { admitted, attempts } = totals(result);
    for (const value of [index, result.totalWealth, admitted, attempts]) row.append(element('td', String(value)));
    body.append(row);
  }
  table.append(head, body);
  details.append(table);
  return details;
}

function sampleLedger(run) {
  const details = element('details', '', 'season-data');
  details.append(element('summary', '看看木匣里的钱去了哪儿'));
  const honest = run.ledger.find(entry => entry.type === 'honest' && entry.stage === 'open');
  const penalty = run.ledger.find(entry => entry.stage === 'forfeit');
  if (honest) {
    const refund = run.ledger.find(entry => entry.id === honest.id && entry.stage === 'refund');
    details.append(element('p', `一位新人原有 ${honest.cash + honest.amount} 枚铜币。开户锁起 ${honest.amount} 枚，手里剩 ${honest.cash} 枚。两笔都发货后取回 ${refund.amount} 枚，最后有 ${refund.cash} 枚。`));
  } else {
    details.append(element('p', '这一档押金下，新人都留在门外。'));
  }
  if (penalty) details.append(element('p', `一次行骗被查到。锁起的 ${penalty.amount} 枚铜币赔给这笔交易的受害者。`));
  else details.append(element('p', '这次没有发生罚没。'));
  return details;
}

export function depositLab({ initial, advanced, locked, getResults, onChange, finish, note }) {
  const current = { ...initial };
  let results = getResults(current.capture);
  const lab = element('div', '', 'deposit-lab');
  const settings = element('div', '', 'deposit-controls');
  const rangeLabel = element('label', '开户押金');
  rangeLabel.htmlFor = 'deposit-range';
  const amount = element('output');
  amount.setAttribute('for', 'deposit-range');
  const range = element('input');
  range.type = 'range';
  range.id = 'deposit-range';
  range.min = '0';
  range.max = '10';
  range.value = String(current.deposit);
  range.disabled = locked;
  settings.append(rangeLabel, amount, range);
  let select;
  if (advanced) {
    const probabilityLabel = element('label', '查获概率');
    probabilityLabel.htmlFor = 'capture-probability';
    select = element('select');
    select.id = 'capture-probability';
    for (const odds of [25, 50, 75, 100]) {
      const option = element('option', `${odds}%`);
      option.value = String(odds);
      option.selected = odds === current.capture;
      select.append(option);
    }
    select.disabled = locked;
    settings.append(probabilityLabel, select);
  }
  const feedback = element('p', '', 'deposit-note');
  const stats = element('dl', '', 'chapter-metrics deposit-stats');
  stats.setAttribute('aria-live', 'polite');
  const details = element('div', '', 'deposit-details');
  const graph = element('div', '', 'deposit-graph');
  const plot = element('canvas', '', 'deposit-plot');
  plot.setAttribute('role', 'img');
  plot.setAttribute('aria-label', '押金与市场总财富折线图，数据可在下方表格中查看');
  const expected = element('p', '', 'deposit-explainer');
  graph.append(plot, expected);
  // Rotating the screen must not reset the slider, open guide or ledger.
  const resize = new ResizeObserver(() => {
    if (!plot.isConnected) resize.disconnect();
    else drawWealth(plot, results, current.deposit);
  });
  resize.observe(plot);
  const guideEntry = element('div');
  guideEntry.id = 'deposit-guide';
  const signal = element('p', '', 'deposit-signal');
  signal.setAttribute('role', 'status');
  let previousCapture;
  let hideSignal;
  const changeLine = element('div', '', 'deposit-signal-space');
  changeLine.append(signal);
  const controls = element('div', '', 'chapter-actions');
  controls.append(button(advanced ? '以这档押金结算 →' : '到夜里看看 →', finish));
  lab.append(guideEntry, settings, changeLine, feedback, stats, graph, details, controls);
  const guide = chartGuide(guideEntry, advanced ? [
    {
      target: () => settings,
      text: () => previousCapture === undefined
        ? `先把押金留在 ${current.deposit} 枚。切换查获率，看同一档押金对换名者的约束。`
        : `押金仍是 ${current.deposit} 枚，查获率从 ${previousCapture}% 换到 ${current.capture}%。这是同一档押金的比较。`,
    },
    {
      target: () => stats,
      text: () => {
        const cost = current.capture * current.deposit / 100;
        return `按 ${current.capture}% 的查获率，${current.deposit} 枚押金平均会被罚没 ${showNumber(cost)} 枚。骗一笔毛得 3 枚，扣掉预期罚没，还剩 ${signed(results[current.deposit].expectedProfit)} 枚。`;
      },
    },
    {
      target: () => graph,
      text: () => {
        const run = results[current.deposit];
        const { admitted, attempts } = totals(run);
        const before = previousCapture === undefined ? null : getResults(previousCapture)[current.deposit];
        if (!before) return `高亮点是当前档。诚实新人进场 ${admitted} 人、换名行骗 ${attempts} 笔，四季后财富 ${run.totalWealth} 枚。切换查获率，曲线和账目会一起更新。`;
        const counts = totals(before);
        return `同一档押金下，诚实新人进场 ${counts.admitted} → ${admitted} 人，换名行骗 ${counts.attempts} → ${attempts} 笔，四季后总财富 ${before.totalWealth} → ${run.totalWealth} 枚。`;
      },
    },
  ] : [
    {
      target: () => settings,
      text: () => `先选一档押金。现在是 ${current.deposit} 铜币。每次拖动都会按同一批商人重算四季，短提示与刚才那一档比较。`,
    },
    {
      target: () => stats,
      text: () => {
        const { admitted, blocked, attempts } = totals(results[current.deposit]);
        return `这一档有 ${admitted} 位诚实新人能进场、${blocked} 位被挡在门外，换名行骗 ${attempts} 次。押金能增加作恶代价，也会挡住钱袋不够的新人。`;
      },
    },
    {
      target: () => graph,
      text: () => `沿横轴看不同押金，沿纵轴看四季后的市场总财富。高亮点是当前档位，共 ${results[current.deposit].totalWealth} 铜币。试着往高档移动，看看挡住新人之后，财富曲线怎么变。`,
    },
  ]);

  function redraw() {
    const { deposit, capture } = current;
    const run = results[deposit];
    const { admitted, blocked, attempts, captured, compensated } = totals(run);
    amount.textContent = `${deposit} 铜币`;
    range.setAttribute('aria-valuetext', amount.textContent);
    feedback.textContent = note(run, deposit, capture);
    stats.replaceChildren(
      measure('四季后总财富', run.totalWealth), measure('诚实新人进场', `${admitted} 人`),
      measure('受挡新人', `${blocked} 人`), measure('换名行骗', `${attempts} 次`),
      measure('查获并赔付', `${captured} 次 · ${compensated} 铜币`),
      measure('骗一笔的预期收益', `${signed(run.expectedProfit)} 铜币`),
    );
    expected.textContent = `查获概率 ${capture}% × 押金 ${deposit} = 预期罚没 ${showNumber(capture * deposit / 100)} 枚。财富含仍留在门外的钱袋与待退押金。`;
    drawWealth(plot, results, deposit);
    const recent = [...details.children].map(child => child.open);
    details.replaceChildren(sampleLedger(run), sweepTable(results, deposit));
    Array.from(details.children).forEach((child, index) => { child.open = recent[index] ?? false; });
    guide.update();
  }

  range.addEventListener('input', () => {
    const previous = current.deposit;
    current.deposit = Number(range.value);
    if (previous === current.deposit) return;
    previousCapture = undefined;
    const delta = results[current.deposit].totalWealth - results[previous].totalWealth;
    signal.textContent = delta === 0 ? '集市财富持平' :
      `集市财富${delta > 0 ? '增加' : '减少'} · ${signed(delta)} 铜币`;
    signal.dataset.change = delta >= 0 ? 'up' : 'down';
    signal.classList.add('shown');
    clearTimeout(hideSignal);
    hideSignal = setTimeout(() => { signal.classList.remove('shown'); signal.textContent = ''; }, 1200);
    onChange({ ...current });
    redraw();
  });
  select?.addEventListener('change', () => {
    clearTimeout(hideSignal);
    signal.classList.remove('shown');
    signal.textContent = '';
    previousCapture = current.capture;
    current.capture = Number(select.value);
    results = getResults(current.capture);
    onChange({ ...current });
    redraw();
  });
  redraw();
  return lab;
}
