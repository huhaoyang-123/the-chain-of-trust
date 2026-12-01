import { SHIP } from '../simulation/trade.js';
import { rateText } from './observatory.js';
import { strategyNames } from '../content/level-one.js';

export function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function button(label, action, { id = '', disabled = false, sound } = {}) {
  const node = element('button', label, 'choice');
  node.type = 'button';
  node.id = id;
  node.disabled = disabled;
  if (sound) node.dataset.sound = sound;
  node.addEventListener('click', action);
  return node;
}

const imagePath = (name, chapter) => `${import.meta.env.BASE_URL}assets/level-${chapter}/${name}.webp`;

export function image(name, className, chapter = 'two') {
  const node = element('img', '', className);
  node.src = imagePath(name, chapter);
  node.alt = '';
  return node;
}

export function marketScene({ scene, character, event } = {}) {
  const stage = element('div', '', 'notice-stage');
  stage.dataset.scene = scene;
  stage.append(image(['night', 'summer'].includes(scene) ? scene : 'market', 'notice-scenery'));
  if (character) {
    const portrait = image(character, 'notice-character', character === 'elder' ? 'one' : 'two');
    portrait.dataset.character = character;
    stage.append(portrait);
  }
  if (event || (character && scene === 'trade')) {
    stage.append(image('player', 'notice-player', 'one'));
    const [player, other] = event?.traders ?? [];
    const left = !player ? 'bundle' : player.move === SHIP ? 'goods' : 'stone';
    const right = !other ? 'bundle' : other.move === SHIP ? other.cargoImage : 'stone';
    stage.append(image(left, 'notice-parcel left', 'one'));
    stage.append(image(right, 'notice-parcel right', ['bowl', 'notions', 'mint'].includes(right) ? 'two' : 'one'));
    if (event) stage.dataset.revealed = '';
  }
  return stage;
}

export function publicBoard(rows, selected, title = '公示牌') {
  const aside = element('aside', '', 'public-board');
  aside.setAttribute('aria-label', title);
  aside.append(element('h3', title), element('p', '发货　◆　　石头　■', 'board-key'));
  for (const { id, name, moves } of rows) {
    const row = element('div', '', 'board-row');
    if (id === selected) row.dataset.selected = '';
    const tiles = element('div', '', 'board-marks');
    if (!moves.length) tiles.append(element('span', '空白', 'board-empty'));
    for (const move of moves) {
      const tile = element('span', move === SHIP ? '◆' : '■', 'board-mark');
      tile.dataset.move = move;
      tiles.append(tile);
    }
    tiles.setAttribute('role', 'img');
    tiles.setAttribute('aria-label', moves.length
      ? moves.map(move => move === SHIP ? '发货' : '发石头').join('、') : '还没有记录');
    row.append(element('strong', name), tiles);
    aside.append(row);
  }
  return aside;
}

const stats = [
  ['发货率', record => rateText(record.shipmentRate)],
  ['本季净收益', record => record.netIncome ?? '—'],
  ['总财富', record => record.totalWealth],
];

function comparisonCard(label, records, mode, changed) {
  const last = records.at(-1);
  const card = element('section', '', 'comparison-card');
  card.dataset.mode = mode;
  card.setAttribute('aria-label', label);
  card.append(element('h3', label));
  const values = element('dl', '', 'chapter-metrics');
  for (const [title, read] of stats) {
    const pair = element('div');
    pair.append(element('dt', title), element('dd', String(read(last))));
    values.append(pair);
  }
  card.append(values);
  const rate = element('progress');
  rate.max = 1;
  rate.value = last.shipmentRate ?? 0;
  rate.setAttribute('aria-label', `${label}发货率`);
  card.append(rate);

  const population = element('ul', '', 'notice-population');
  for (const [id, strategy] of Object.entries(strategyNames)) {
    const item = element('li', `${strategy.label} ${last.counts[id]} 人`);
    item.dataset.strategy = id;
    if (id === changed) item.classList.add('metric-change');
    population.append(item);
  }
  card.append(population);

  if (records.length > 1) {
    const details = element('details', '', 'season-data');
    details.append(element('summary', '回看各季'));
    const history = element('ol', '', 'chapter-history');
    for (const record of records.slice(1)) {
      const line = element('li', `第 ${record.quarter} 季 · 发货 ${rateText(record.shipmentRate)} · 净收益 ${record.netIncome} · 余额 ${record.totalWealth}`);
      const counts = Object.entries(strategyNames).map(([id, strategy]) => `${strategy.label} ${record.counts[id]} 人`);
      line.append(element('small', counts.join(' · ')));
      history.append(line);
    }
    details.append(history);
    card.append(details);
  }
  return card;
}

export function compareMarkets(privateRecords, publicRecords) {
  const privateLast = privateRecords.at(-1);
  const publicLast = publicRecords.at(-1);
  const change = element('p', '开市 · 两边的策略人数相同，发货率将在第一季结束后记入账本。', 'feedback-note');
  change.setAttribute('role', 'status');
  let largest;
  if (privateLast.quarter) {
    const changes = Object.keys(strategyNames).map(id => ({
      id,
      privateCount: privateLast.counts[id] - privateRecords.at(-2).counts[id],
      publicCount: publicLast.counts[id] - publicRecords.at(-2).counts[id],
    }));
    const magnitude = row => Math.max(Math.abs(row.privateCount), Math.abs(row.publicCount));
    largest = changes.reduce((winner, row) => magnitude(row) > magnitude(winner) ? row : winner);
    const gap = (publicLast.shipmentRate - privateLast.shipmentRate) * 100;
    const gapText = gap ? `公开记录发货率${gap > 0 ? '高' : '低'} ${Number(Math.abs(gap).toFixed(1))} 个百分点` : '本季发货率持平';
    const signed = count => count > 0 ? `+${count}` : String(count).replace('-', '−');
    const movement = magnitude(largest)
      ? `人数变化最大的一类是${strategyNames[largest.id].label}（私下 ${signed(largest.privateCount)} 人，公开 ${signed(largest.publicCount)} 人）`
      : '两边各策略人数与上季相同';
    if (!magnitude(largest)) largest = undefined;
    change.textContent = `第 ${privateLast.quarter} 季 · ${gapText}。 ${movement}。`;
  }
  const block = element('div');
  block.id = 'notice-comparison-guide';
  const comparison = element('div', '', 'market-comparison');
  comparison.append(comparisonCard('私下记录', privateRecords, 'private', largest?.id),
    comparisonCard('公开记录', publicRecords, 'public', largest?.id));
  block.append(change, comparison);
  return { block, change, comparison };
}

const shortSeal = seal => seal.slice(0, 8);

export function showSeals(result, demo) {
  const block = element('div', '', 'seal-demo');
  const summary = element('div', '', 'seal-checks');
  summary.setAttribute('role', 'status');
  summary.append(
    element('p', result.coherent ? '本地链 · 印纹相合' : '本地链 · 有断印'),
    element('p', result.anchored ? '独立末印 · 相合' : '独立末印 · 对不上'),
  );
  const anchor = element('div', '', 'seal-anchor');
  const saved = element('code', shortSeal(demo.reference));
  saved.title = demo.reference;
  anchor.append(element('span', '独立保存的末印'), saved);
  const list = element('ol', '', 'seal-entries');
  for (const record of result.rows) {
    const row = element('li');
    row.dataset.valid = record.matches && record.contentMatches && record.linkMatches ? 'yes' : 'no';
    const seal = element('code', shortSeal(record.seal), 'seal-stamp');
    seal.title = record.seal;
    const sealFace = element('span', '', 'seal-face');
    sealFace.append(seal);
    if (!record.matches) {
      const expected = element('code', shortSeal(record.expected), 'seal-expected');
      expected.title = record.expected;
      const recalc = element('span');
      recalc.append('应为 ', expected);
      sealFace.append(recalc);
    }
    const previous = element('code', shortSeal(record.previous));
    previous.title = record.previous;
    const status = !record.contentMatches ? '内容与印不符' : !record.linkMatches
      ? '前一枚印对不上' : !record.matches ? '上游已断' : '印纹相合';
    const statusNode = element('span', status, 'seal-status');
    const trades = record.moves.map(([name, move]) => `${name}${move === SHIP ? '交货' : '交石头'}`).join(' · ');
    const chain = element('span', '', 'seal-link');
    chain.append('承接 ', previous);
    row.append(element('strong', `第 ${record.number} 条`), element('span', trades, 'seal-trade'), chain, sealFace, statusNode);
    list.append(row);
  }
  block.append(summary, anchor, list);
  return block;
}
