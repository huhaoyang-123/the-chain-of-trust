import { button, element, image } from './noticeboard.js';

export const percent = rate => `${Number((rate * 100).toFixed(1))}%`;
export const signed = value => value > 0 ? `+${value}` : String(value).replace('-', '−');

export function storyFrame(root, headingId, { title, lines = [], backdrop, extra, controls = [], stageOverlay }) {
  const nodes = [];
  if (backdrop) {
    const vista = element('div', '', 'notice-vista');
    const stage = element('div', '', 'notice-stage finale-stage');
    stage.dataset.scene = backdrop;
    stage.append(image(backdrop, 'notice-scenery', 'five'));
    if (stageOverlay) stage.append(stageOverlay);
    vista.append(stage);
    nodes.push(vista);
  }
  const article = element('article', '', 'paper chapter-paper finale-paper');
  const heading = element('h2', title);
  heading.id = headingId;
  heading.tabIndex = -1;
  article.append(heading, ...lines.map(line => element('p', line, 'chapter-prose')));
  if (extra) article.append(extra);
  if (controls.length) {
    const actions = element('div', '', 'chapter-actions finale-actions');
    actions.append(...controls);
    article.append(actions);
  }
  root.replaceChildren(...nodes, article);
}

export function ledgerTable(caption, keys, rows) {
  const table = element('table', '', 'cabinet-table finale-table');
  table.append(element('caption', caption));
  const head = table.createTHead().insertRow();
  for (const name of keys) {
    const cell = element('th', name);
    cell.scope = 'col';
    head.append(cell);
  }
  const body = table.createTBody();
  for (const [label, ...values] of rows) {
    const row = body.insertRow();
    const cell = element('th', String(label));
    cell.scope = 'row';
    row.append(cell, ...values.map(value => element('td', String(value))));
  }
  return table;
}

export function rangeField({ id, label, min, max, value, unit, disabled = false, onChange }) {
  const block = element('label', '', 'finale-field');
  const metric = element('output', `${value} ${unit}`);
  const input = element('input');
  input.type = 'range';
  input.id = id;
  input.min = min;
  input.max = max;
  input.value = value;
  input.disabled = disabled;
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => {
    metric.textContent = `${input.value} ${unit}`;
    onChange(Number(input.value));
  });
  block.append(element('span', label), metric, input);
  return block;
}

export function checkField({ id, label, checked, disabled = false, onChange }) {
  const field = element('label', '', 'finale-check');
  const input = element('input');
  input.type = 'checkbox';
  input.id = id;
  input.checked = checked;
  input.disabled = disabled;
  input.addEventListener('change', () => onChange(input.checked));
  field.append(input, element('span', label));
  return field;
}

export function countsChart(caption, records, labels, read) {
  const figure = element('figure', '', 'finale-figure');
  figure.append(element('figcaption', caption));
  const legend = element('ul', '', 'finale-legend');
  labels.forEach((label, index) => {
    const mark = element('li', label);
    mark.dataset.series = index;
    legend.append(mark);
  });
  figure.append(legend);
  const list = element('ol', '', 'finale-stacks');
  for (const entry of records) {
    const row = element('li');
    const values = read(entry);
    row.append(element('span', entry.quarter ? `第 ${entry.quarter} 季` : '开市'));
    const strip = element('div', '', 'finale-stack');
    const fact = values.map((count, index) => `${labels[index]} ${count} 人`).join('、');
    strip.setAttribute('role', 'img');
    strip.setAttribute('aria-label', fact);
    strip.title = fact;
    values.forEach((count, index) => {
      if (!count) return;
      const tile = element('span', String(count));
      tile.dataset.series = index;
      tile.style.flexGrow = count;
      tile.setAttribute('aria-hidden', 'true');
      strip.append(tile);
    });
    row.append(strip);
    list.append(row);
  }
  figure.append(list);
  return figure;
}

function lineChart(caption, values, categories, ariaLabel, guideIndex) {
  const figure = element('figure', '', 'finale-figure wealth-line');
  figure.append(element('figcaption', caption));
  const low = Math.min(...values, 0);
  const high = Math.max(...values, 1);
  const canvas = element('canvas');
  canvas.width = 700;
  canvas.height = 165;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', ariaLabel);
  const ctx = canvas.getContext('2d');
  const xAt = index => 16 + index * 668 / Math.max(1, values.length - 1);
  const yAt = value => 134 - (value - low) / (high - low) * 112;
  ctx.strokeStyle = '#9b9b8c';
  ctx.beginPath();
  ctx.moveTo(12, yAt(0));
  ctx.lineTo(688, yAt(0));
  ctx.stroke();
  if (guideIndex !== undefined) {
    ctx.strokeStyle = '#934b39';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(xAt(guideIndex), 10);
    ctx.lineTo(xAt(guideIndex), 151);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = '#36574e';
  ctx.fillStyle = '#36574e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  values.forEach((value, index) => {
    if (index === 0) ctx.moveTo(xAt(index), yAt(value));
    else ctx.lineTo(xAt(index), yAt(value));
  });
  ctx.stroke();
  values.forEach((value, index) => {
    ctx.beginPath();
    ctx.arc(xAt(index), yAt(value), 4, 0, Math.PI * 2);
    ctx.fill();
  });
  const axis = element('ol', '', 'wealth-axis');
  categories.forEach(label => axis.append(element('li', label)));
  figure.append(canvas, axis);
  return figure;
}

export function wealthChart(records) {
  const values = records.map(entry => entry.wealth);
  const quarters = records.map(entry => entry.quarter || '开市');
  const aria = quarters.map((quarter, index) => `${quarter} ${values[index]} 铜币`).join('、');
  return lineChart('市场总财富 · 铜币', values, quarters, aria);
}

export function thresholdChart(values, mark) {
  const aria = values.map((value, index) => `${index} 席时差额 ${value.toFixed(2)} 铜币`).join('、');
  return lineChart('袖中人比老算盘多赚多少 · 铜币/页', values, ['0 席', `${mark} 席`, '16 席'], aria, mark);
}

export function choiceTray(labels, selected, onSelect) {
  const tray = element('div', '', 'finale-choice-tray');
  labels.forEach(({ id, label }) => {
    const item = button(label, () => onSelect(id), { id });
    item.setAttribute('aria-pressed', String(id === selected));
    tray.append(item);
  });
  return tray;
}

export function storyText(line) {
  return line.replace(/^(?:- )?\*（[^）]*）\*\s*/, '');
}
