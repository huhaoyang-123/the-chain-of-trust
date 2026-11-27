import { SEASONS, strategyNames } from '../content/level-one.js';

const ids = Object.keys(strategyNames);
const byId = id => document.getElementById(id);
export const rateText = rate => rate === null ? '—' : `${Number((rate * 100).toFixed(1))}%`;
const seasonName = q => q ? `第 ${q} 季` : '开市';

function barChart(target, records, read, ceiling, format) {
  const slots = Array.from({ length: SEASONS + 1 }, (_, q) => {
    const value = records[q] ? read(records[q]) : null;
    const li = document.createElement('li');
    const label = document.createElement('span');
    const number = document.createElement('strong');
    const well = document.createElement('span');
    const bar = document.createElement('span');
    label.textContent = q ? String(q) : '开市';
    number.textContent = value === null ? '—' : format(value);
    well.className = 'bar-well';
    bar.className = 'bar';
    well.setAttribute('aria-hidden', 'true');
    bar.style.setProperty('--bar', `${value === null ? 0 : (value / ceiling) * 100}%`);
    if (value === 0) bar.dataset.zero = '';
    well.append(bar);
    li.append(number, well, label);
    li.setAttribute('aria-label', `${seasonName(q)} ${number.textContent}`);
    return li;
  });
  target.replaceChildren(...slots);
}

function drawStrategies(records, animateChanges) {
  const legend = ids.map(id => {
    const item = document.createElement('li');
    const { label, mark } = strategyNames[id];
    item.dataset.strategy = id;
    const chip = document.createElement('span');
    chip.textContent = mark;
    chip.setAttribute('aria-hidden', 'true');
    item.append(chip, label);
    return item;
  });
  byId('strategy-legend').replaceChildren(...legend);

  const rows = [...records].reverse().map(record => {
    const row = document.createElement('div');
    row.dataset.quarter = record.quarter;
    const title = document.createElement('span');
    const strip = document.createElement('div');
    title.textContent = seasonName(record.quarter);
    strip.className = 'strategy-strip';
    strip.setAttribute('role', 'img');
    strip.setAttribute('aria-label', ids.map(id => `${strategyNames[id].label} ${record.counts[id]} 人`).join('，'));
    const animateRow = animateChanges && record === records.at(-1);
    const changes = new Map(record.changes?.map(change => [change.merchantId, change]));
    const peers = new Set(record.changes?.map(change => change.peerId));
    for (const { id, strategy } of record.population) {
      const chip = document.createElement('span');
      chip.dataset.strategy = strategy;
      chip.textContent = strategyNames[strategy].mark;
      chip.setAttribute('aria-hidden', 'true');
      const change = changes.get(id);
      if (animateRow && peers.has(id)) chip.dataset.peer = '';
      if (animateRow && change) {
        chip.dataset.previous = strategyNames[change.from].mark;
        chip.dataset.from = change.from;
      }
      strip.append(chip);
    }
    row.append(title, strip);
    return row;
  });
  byId('strategy-history').replaceChildren(...rows);
}

export function initialMetrics(market) {
  const counts = Object.fromEntries(ids.map(id => [id, 0]));
  for (const merchant of market.agents) counts[merchant.strategy] += 1;
  return {
    quarter: 0, shipmentRate: null, netIncome: null,
    totalWealth: market.agents.reduce((sum, merchant) => sum + merchant.wallet, 0), counts,
    population: market.agents, changes: [],
  };
}

export function renderPredictionOptions(counts, selected) {
  const options = ids.map(id => {
    const { label, mark, description } = strategyNames[id];
    const option = document.createElement('label');
    const input = document.createElement('input');
    const chip = document.createElement('span');
    const name = document.createElement('strong');
    const count = document.createElement('span');
    const rule = document.createElement('span');
    option.dataset.strategy = id;
    input.type = 'radio';
    input.name = 'strategy';
    input.value = id;
    input.required = true;
    input.checked = id === selected;
    input.disabled = Boolean(selected);
    input.setAttribute('aria-labelledby', `prediction-name-${id}`);
    input.setAttribute('aria-describedby', `prediction-count-${id} prediction-rule-${id}`);
    chip.className = 'strategy-mark';
    chip.textContent = mark;
    chip.setAttribute('aria-hidden', 'true');
    name.id = `prediction-name-${id}`;
    name.textContent = label;
    count.id = `prediction-count-${id}`;
    count.className = 'prediction-count';
    count.textContent = `开市 ${counts[id]} 人`;
    rule.id = `prediction-rule-${id}`;
    rule.className = 'prediction-rule';
    rule.textContent = description;
    option.append(input, chip, name, count, rule);
    return option;
  });
  byId('prediction-options').replaceChildren(...options);
}

export function predictionFeedback(latest, guess) {
  const name = strategyNames[guess].label;
  if (latest.quarter < SEASONS) {
    return { heading: '你的预测', copy: `你选了「${name}」。到第六季末，再看哪种策略人数最多。` };
  }

  const highest = Math.max(...Object.values(latest.counts));
  const winners = ids.filter(id => latest.counts[id] === highest);
  const winningNames = winners.map(id => `「${strategyNames[id].label}」`).join('、');
  const ranking = winners.length === 1
    ? `${winningNames}以 ${highest} 人排在第一。`
    : `${winningNames}各有 ${highest} 人，并列第一。`;
  const correct = winners.includes(guess);
  return {
    heading: correct ? '猜中了！' : '这次猜错了',
    copy: correct
      ? `你选了「${name}」。第六季末，${ranking}`
      : `你选的「${name}」在第六季末有 ${latest.counts[guess]} 人。${ranking}`,
  };
}

export function renderObservatory(records, animateChanges = false) {
  const latest = records.at(-1);
  byId('quarter-value').textContent = `${latest.quarter} / ${SEASONS}`;
  byId('rate-value').textContent = rateText(latest.shipmentRate);
  byId('income-value').textContent = latest.netIncome ?? '—';
  byId('wealth-value').textContent = latest.totalWealth;

  const population = Object.values(records[0].counts).reduce((sum, count) => sum + count, 0);
  const wealthMax = records[0].totalWealth + population * 4 * SEASONS;
  barChart(byId('rate-chart'), records, record => record.shipmentRate, 1, rateText);
  barChart(byId('wealth-chart'), records, record => record.totalWealth, wealthMax, String);
  drawStrategies(records, animateChanges);
  const transfers = new Map();
  for (const { from, strategy } of latest.changes) {
    const label = `${strategyNames[from].label} → ${strategyNames[strategy].label}`;
    transfers.set(label, (transfers.get(label) ?? 0) + 1);
  }
  byId('season-movement').textContent = latest.quarter === 0
    ? '开市时，商人还没有改变做法。'
    : transfers.size
      ? `第 ${latest.quarter} 季 · ${[...transfers].map(([label, count]) => `${label} ${count} 人`).join(' · ')}`
      : `第 ${latest.quarter} 季 · 本季无人换策略。`;

  const rows = records.map(record => {
    const row = document.createElement('tr');
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = seasonName(record.quarter);
    row.append(label);
    for (const value of [rateText(record.shipmentRate), record.netIncome ?? '—',
      record.totalWealth, ...ids.map(id => record.counts[id])]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  });
  byId('season-rows').replaceChildren(...rows);

  const complete = latest.quarter === SEASONS;
  byId('step-season').disabled = complete;
  byId('run-seasons').disabled = complete;
  byId('reset-market').disabled = latest.quarter === 0;
  byId('lesson-next').hidden = !complete;
  byId('market-end-note').textContent = complete
    ? `第 1 季发货率 ${rateText(records[1].shipmentRate)}，第 6 季为 ${rateText(latest.shipmentRate)}。`
    : '六季过后，再听长老说完。';
}

export function marketReflection(records) {
  const [initial, first] = records;
  const last = records.at(-1);
  const stalled = last.totalWealth === records.at(-2).totalWealth
    ? '这一季账面财富停在原处。' : '';
  return `这次推演中，发货率从第 1 季的 ${rateText(first.shipmentRate)} 变为第 ${last.quarter} 季的 ${rateText(last.shipmentRate)}。到最后一季，本季净收益为 ${last.netIncome} 铜币，市场总财富从开市的 ${initial.totalWealth} 枚变为 ${last.totalWealth} 枚。${stalled}`;
}
