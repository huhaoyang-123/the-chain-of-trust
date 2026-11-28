import { engravings } from '../content/level-four.js';
import { cabinetFee, cabinetOpeningWealth, cabinetRules, settleCabinet } from '../simulation/cabinet.js';
import { SHIP, STONE } from '../simulation/trade.js';
import { button, element, image } from './noticeboard.js';
import { chartGuide } from './chart-guide.js';

const signed = number => number > 0 ? `+${number}` : String(number).replace('-', '−');

function table(caption, columns, rows) {
  const ledger = element('table', '', 'cabinet-table');
  ledger.append(element('caption', caption));
  const header = ledger.createTHead().insertRow();
  for (const label of columns) {
    const cell = element('th', label);
    cell.scope = 'col';
    header.append(cell);
  }
  const body = ledger.createTBody();
  for (const [label, ...values] of rows) {
    const row = body.insertRow();
    const key = element('th', label);
    key.scope = 'row';
    row.append(key, ...values.map(value => element('td', String(value))));
  }
  return ledger;
}

export function cabinetScene(backdrop) {
  const stage = element('div', '', 'notice-stage cabinet-stage');
  stage.dataset.scene = backdrop;
  stage.append(image(backdrop, 'notice-scenery', 'four'));
  return stage;
}

export function ruleName(rules) {
  return engravings.filter(({ id }) => rules[id]).map(({ label }) => label).join('、') || '旧石台';
}

function payoffsTable(rules) {
  const cargoOnly = { ...rules, forfeiture: false };
  return table('交货收益 · 先记你，再记对方（手续费与罚没另算）', ['你 / 对方', '发货', '发石头'],
    [['发货', SHIP], ['发石头', STONE]].map(([label, move]) => [
      label, ...[SHIP, STONE].map(other =>
        settleCabinet(cargoOnly, move, other).payoffs.map(signed).join(' / ')),
    ]));
}

const trialCases = {
  exchange: { label: '两包真货', move: SHIP },
  late: { label: '只来一包', move: null },
  stone: { label: '货遇石头', move: STONE },
};

const trialNotes = {
  exchanged: '这两包照常交换。',
  returned: '日落时另一包仍没来。先入柜的货退回原主。',
  held: '另一包没来。先交的货留在柜里，没有退回的时限。',
  rejected: '验出石头，买卖取消。真货和石头各归原主。',
  'no-trade': '另一头空着，先到的人把货带回去了。',
};

function parcel(label, name, disposition) {
  const item = element('div', '', 'cabinet-parcel');
  item.append(element('strong', label));
  if (name) item.append(image(name, 'cabinet-parcel-art', 'one'));
  item.append(element('span', disposition, 'cabinet-disposition'));
  return item;
}

function trialResult(result, trial) {
  const exchangedWithStone = trial === 'stone' && result.status === 'exchanged';
  const note = exchangedWithStone ? '石台当场交割。对方取走了货，你拿到一块石头。' : trialNotes[result.status];
  const tray = element('div', '', 'cabinet-tray');
  tray.append(
    parcel('你的货', 'cloth', ({
      exchanged: '交给对方', returned: '退回', held: '锁在柜中', rejected: '退回', 'no-trade': '带回',
    })[result.status]),
    parcel('对方的包裹', ({ exchange: 'cloth', stone: 'stone' })[trial],
      trial === 'late' ? '未到' : result.status === 'rejected' ? '退回' : '交给你'),
  );

  const receipt = element('div', '', 'cabinet-receipt');
  receipt.dataset.status = result.status;
  receipt.id = 'cabinet-preview-result';
  receipt.tabIndex = -1;
  receipt.setAttribute('role', 'status');
  receipt.append(tray, element('p', note), element('p',
    `货款与罚没 ${signed(result.payoffs[0])} / ${signed(result.payoffs[1])} · 力钱 ${result.fee} 铜币`,
    'cabinet-numbers'));
  if (result.bondsTaken) receipt.append(element('p', `石头一方的 ${result.bondsTaken} 枚履约保证金赔给你。`));
  return receipt;
}

export function workbench({ rules, trial, locked, onRule, onTrial, guideState }) {
  const block = element('div');
  block.id = 'cabinet-workbench-guide';
  const layout = element('div', '', 'cabinet-workbench');
  const fieldset = element('fieldset', '', 'cabinet-rules');
  fieldset.append(element('legend', '在柜门上刻字'));
  for (const { id, label, text } of engravings) {
    const choice = element('label', '', 'cabinet-rule');
    const input = element('input');
    input.type = 'checkbox';
    input.id = `cabinet-rule-${id}`;
    input.checked = rules[id];
    input.disabled = locked || (id !== 'escrow' && !rules.escrow);
    input.setAttribute('aria-label', label);
    input.setAttribute('aria-describedby', `cabinet-rule-copy-${id}`);
    input.addEventListener('change', () => onRule(id, input.checked));
    const words = element('span', '', 'cabinet-rule-words');
    const cost = element('small', `+${cabinetRules[id]} 铜币`);
    const copy = element('span', text, 'cabinet-engraving');
    copy.id = `cabinet-rule-copy-${id}`;
    words.append(element('strong', label), cost, copy);
    choice.append(input, words);
    fieldset.append(choice);
  }
  if (!locked && !rules.escrow) {
    fieldset.append(element('p', '退款和罚没须先启用托管验货。', 'cabinet-note'));
  }
  const fee = element('p', `每次尝试共收 ${cabinetFee(rules)} 铜币`, 'cabinet-numbers metric-change');
  fieldset.append(fee);
  const sample = element('section', '', 'cabinet-sample');
  const payoffs = payoffsTable(rules);
  sample.append(payoffs);
  let receipt;
  let result;
  if (!locked) {
    const controls = element('div', '', 'cabinet-trial-controls');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', '试刻情形');
    for (const [id, spec] of Object.entries(trialCases)) {
      const choice = button(spec.label, () => onTrial(id), { id: `cabinet-trial-${id}` });
      choice.setAttribute('aria-pressed', String(trial === id));
      controls.append(choice);
    }
    sample.append(controls);
    if (trial) {
      result = settleCabinet(rules, SHIP, trialCases[trial].move);
      receipt = trialResult(result, trial);
      sample.append(receipt);
    }
    else sample.append(element('p', '拿一笔买卖试试柜门。试刻不计入五季账本。', 'cabinet-note'));
  }
  layout.append(fieldset, sample);
  block.append(layout);
  const ruleEffect = {
    exchanged: trial === 'stone' ? '没有托管验货，石头也在旧石台上照常交割。' : '两包都是真货，可以照常交割。',
    returned: '托管先收下货，超时退款在日落时把货退回。',
    held: '托管收下了货，这次却没有刻超时退款。另一包不来，货就继续锁着。',
    rejected: '托管验货拦住石头，取消交割，真货与石头各自退回。',
    'no-trade': '没有托管，另一头也没来。没有交割，先到的人把货带回。',
  };
  chartGuide(block, [
    { target: () => receipt?.querySelector('.cabinet-tray') ?? payoffs, anchor: () => receipt ?? payoffs,
      text: () => trial ? `这一笔是「${trialCases[trial].label}」。先看两只包裹各自装了什么，或者谁没把包裹送来。`
        : '收益表按你的出手读行，按对方的出手读列。封柜前可以挑一种情形试刻，看看两包货分别去了哪里。' },
    { target: () => fieldset, anchor: () => layout, text: () => result ? ruleEffect[result.status]
      : '托管验货决定能否交割，超时退款决定等到日落怎么办，违约罚没决定验出石头后是否赔付。' },
    { target: () => receipt?.querySelector('.cabinet-numbers') ?? fee, anchor: () => receipt ?? fee,
      text: () => result ? `这笔先记你 ${signed(result.payoffs[0])}、再记对方 ${signed(result.payoffs[1])} 枚，已含这笔罚没。另收力钱 ${result.fee} 枚，取消或等待的尝试也会收取。`
        : `眼下每次尝试收 ${cabinetFee(rules)} 枚力钱。试刻时看单笔收益，五季账本还要从整个集市扣去这些费用。` },
  ], guideState);
  return block;
}

export function quarterLedger(run, through) {
  const rows = run.quarters.slice(0, through).map(season => [
    `第 ${season.quarter} 季`, signed(season.net), season.fees, season.pending, season.wealth,
  ]);
  return table('五季账本 · 铜币 / 件', ['季度', '净增', '力钱', '冻结货物', '总财富'], [
    ['开市', '—', '—', 0, cabinetOpeningWealth],
    ...rows,
  ]);
}

export function orderReceipt(result) {
  const returned = result.status === 'rejected';
  const tray = element('div', '', 'cabinet-tray cabinet-order');
  tray.dataset.status = result.status;
  tray.append(
    parcel('布商的绸缎', 'cloth', returned ? '原卷退回' : '被骗子取走'),
    parcel('另一包', 'stone', returned ? '石头退回' : '石头留在石台'),
  );
  const receipt = element('div', '', 'cabinet-receipt');
  receipt.append(tray, element('p',
    `布商 ${signed(result.payoffs[0])} / 对方 ${signed(result.payoffs[1])} 铜币 · 力钱另计 ${result.fee} 铜币`,
    'cabinet-numbers'));
  return receipt;
}

export function outcomeLedger(run, attempts) {
  const block = element('div', '', 'cabinet-outcome');
  block.id = 'cabinet-outcome-guide';
  const delay = run.guardedDelay ? '守住' : `失守，${run.quarters.at(-1).pending} 件货仍冻结`;
  const order = run.guardedOrder ? '守住，绸缎退回' : '失守，绸缎被取走';
  const facts = element('ul', '', 'cabinet-facts');
  for (const line of [`磨洋工 · ${delay}`, `布商的大单 · ${order}`,
    `财富增长 ${run.growth} / 5 季 · 力钱共 ${run.fees} 铜币`]) {
    facts.append(element('li', line));
  }
  const ledger = quarterLedger(run, run.quarters.length);
  const slow = run.quarters.find(season => season.net <= 0);
  if (slow) ledger.tBodies[0].rows[slow.quarter].classList.add('metric-change');
  block.append(facts, ledger);
  let history;
  if (attempts.length > 1) {
    history = element('details', '', 'cabinet-history');
    history.append(element('summary', '比一比历次封柜'), table('每只柜从 120 铜币开市',
      ['规则', '总财富', '力钱', '结果'], attempts.map(attempt => [
        ruleName(attempt.rules), attempt.quarters.at(-1).wealth, attempt.fees,
        ({ passed: '过关', loose: '失守', costly: '力钱过高' })[attempt.verdict],
      ])));
    block.append(history);
  }
  chartGuide(block, [
    { target: () => facts, text: () => `先看两次挑战。磨洋工这一关${delay}，布商的大单${order}。五季财富还须每季都增加。` },
    { target: () => slow ? ledger.tBodies[0].rows[slow.quarter] : ledger, anchor: () => ledger, text: () => slow
      ? `第 ${slow.quarter} 季普通买卖添了 ${slow.goodsGain} 枚，力钱收了 ${slow.fees} 枚，净变化是 ${signed(slow.net)} 枚。五季之中有一季未增长就达不到要求。`
      : `五季净增都是正数。这只柜一共收了 ${run.fees} 枚力钱，最后还剩 ${run.quarters.at(-1).wealth} 枚。` },
    { target: () => history ?? ledger, text: () => history
      ? `展开历次封柜记录。每次从 ${cabinetOpeningWealth} 枚开市，对照末季财富、力钱和结果，就能看到改刻规则做了什么。`
      : `每次封柜都从 ${cabinetOpeningWealth} 枚开市。重铸后可以把改刻前后的末季财富与力钱摆在一起比较。` },
  ]);
  return block;
}
