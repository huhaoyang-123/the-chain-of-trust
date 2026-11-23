import { manuscript as text } from '../content/finale.js';
import { cabinetFee, cabinetRules, sealCabinet } from '../simulation/cabinet.js';
import { runSandbox, sandboxSettings, scenarios } from '../simulation/sandbox.js';
import { button, element } from '../ui/noticeboard.js';
import { checkField, countsChart, ledgerTable, percent, rangeField, signed, storyFrame, storyText, wealthChart } from '../ui/finale.js';

const headings = ['老好人', '骗子', '以牙还牙', '记仇者', '换马甲者'];
const challenges = {
  free: '分好二十位商人，再把规矩一样一样摆到石台上。',
  cheats: '十个骗子已经进集市。六季后经营财富须净增至少十八枚，最后两季平均互相发货率须达到三成。',
  broker: '大庄家开市握有四成七的份额。保留封印账，守住第二、第四、第六季的大单，并让经营财富增长。',
  goods: '总有人把另一头晾到天黑。六季内至少实际退回一件逾时货，结算时柜里没有冻结的货，经营财富还得增加。',
};
const endingTitles = { prosper: '集市繁荣', quiet: '集市萧条', collapse: '集市崩溃' };
const pages = [
  { kind: 'spring', shortLabel: '开春' },
  { kind: 'rules', shortLabel: '你来布置集市' },
  { kind: 'run', shortLabel: '集市的季度账' },
  { kind: 'ending', shortLabel: '集市的结局' },
  { kind: 'epilogue', shortLabel: '尾声' },
].map(page => ({ ...page, chapter: 6 }));
const ruleIndex = pages.findIndex(page => page.kind === 'rules');

function eventWords(event) {
  const story = text['终-1'];
  const words = {
    aliases: `这一季有 ${event.count} 位商人换成空白名字，旧名的红格还在原处。`,
    newcomers: `${event.count} 位生面孔到石台前报上名字，交了这次规定的开户押金。`,
    held: `又有 ${event.count} 件货锁在柜里。另一头的人一直没来。`,
    defended: `大庄家占 ${percent(event.share)}。他拿着另一摞账来，公示牌没有变。`,
    losses: `这一季有 ${event.count} 笔买卖，一边交出货，另一边只拿了石头。`,
    sleeve: storyText(story[5]),
    plenty: storyText(story[6]),
    quiet: storyText(story[7]),
    rewrite: `大庄家占 ${percent(event.share)}。新的账替掉了原账，铁柜那笔款被撤回。`,
    refund: `日落后，铁柜把 ${event.count} 件没人接的货退给原主。`,
    compensation: `查到换名字后的违约，赔给对方 ${event.count} 枚押金。`,
    ink: '墨水账上一格红痕被涂掉，又抹成了绿格。',
    wait: `有 ${event.count} 笔小单嫌等得太久，包裹没上石台。`,
  };
  return words[event.type];
}

function numericField(id, label, value, min, max, disabled, update) {
  const field = element('label', '', 'finale-number');
  const input = element('input');
  input.type = 'number';
  input.id = id;
  input.value = value;
  input.min = min;
  input.max = max;
  input.step = 1;
  input.disabled = disabled;
  input.addEventListener('input', () => update(input.valueAsNumber));
  field.append(element('span', label), input);
  return field;
}

function selectField(id, label, options, selected, disabled, update) {
  const field = element('label', '', 'finale-number');
  const menu = element('select');
  menu.id = id;
  menu.setAttribute('aria-label', label);
  menu.disabled = disabled;
  for (const [key, name] of options) {
    const option = element('option', name);
    option.value = key;
    option.selected = key === selected;
    menu.append(option);
  }
  menu.addEventListener('change', () => update(menu.value));
  field.append(element('span', label), menu);
  return field;
}

function marketSection(title) {
  const fieldset = element('fieldset', '', 'sandbox-section');
  fieldset.append(element('legend', title));
  return fieldset;
}

export function createSandbox({ root, advance, rewind, restartGame, focus }) {
  let current;
  let draft = sandboxSettings();
  let run = null;
  let through = 0;
  const attempts = [];

  const frame = options => storyFrame(root, 'sandbox-title', options);
  const next = label => button(label, advance);

  function replaceRules(id) {
    rules();
    focus(id);
  }

  function validDraft() {
    const countOk = draft.counts.every(value => Number.isInteger(value) && value >= 0 && value <= 20) &&
      draft.counts.reduce((sum, value) => sum + value, 0) === 20;
    return countOk && Number.isInteger(draft.quarters) && draft.quarters >= 4 && draft.quarters <= 10 &&
      Number.isInteger(draft.seed) && draft.seed >= 0 && draft.seed <= 0xffffffff;
  }

  function rules() {
    const locked = Boolean(run);
    const fixed = draft.scenario !== 'free';
    const extra = element('div', '', 'sandbox-builder');
    const intro = element('div', '', 'sandbox-intro');
    intro.append(selectField('sandbox-scenario', '集市场景', Object.entries(scenarios).map(([key, spec]) => [key, spec.title]),
      draft.scenario, locked, key => {
        draft = sandboxSettings(key);
        replaceRules('sandbox-scenario');
      }), element('p', challenges[draft.scenario], 'chapter-prose'));
    const groups = element('div', '', 'sandbox-groups');
    const people = marketSection('布置摊位');
    const openingCount = element('p', '', 'finale-facts');
    openingCount.setAttribute('role', 'status');
    const submit = button(locked ? '回看这次推演 →' : '按这些规矩开市 →', () => {
      if (!run) {
        if (!validDraft()) return;
        run = runSandbox(draft);
      }
      advance();
    });

    function refreshCounts() {
      const count = draft.counts.reduce((sum, value) => sum + (Number.isFinite(value) ? value : 0), 0);
      openingCount.textContent = `已有 ${count} / 20 位商人。${validDraft() ? '' : '请核对人数、季度和种子。'}`;
      submit.disabled = !locked && !validDraft();
    }
    headings.forEach((name, index) => people.append(numericField(`sandbox-person-${index}`, name,
      draft.counts[index], 0, 20, locked || fixed, value => {
        draft.counts[index] = value;
        refreshCounts();
      })));
    people.append(openingCount, numericField('sandbox-quarters', '推演季度', draft.quarters, 4, 10, locked || fixed, value => {
      draft.quarters = value;
      refreshCounts();
    }), numericField('sandbox-seed', '配对种子', draft.seed, 0, 0xffffffff, locked || fixed, value => {
      draft.seed = value;
      refreshCounts();
    }));
    const market = marketSection('公示牌与木匣');
    market.append(selectField('sandbox-ledger', '账本', [['ink', '普通墨水'], ['seal', '封印牌']], draft.ledger, locked,
      value => { draft.ledger = value; replaceRules('sandbox-ledger'); }));
    market.append(rangeField({
      id: 'sandbox-deposit', label: '开户押金', min: 0, max: 10, value: draft.deposit, unit: '铜币', disabled: locked,
      onChange: value => { draft.deposit = value; },
    }), element('p', '新开户的人须拿得出押金。查到换名行骗，押金赔给对方。', 'finale-note'));
    const iron = marketSection('铁柜');
    for (const [key, label] of [['escrow', '托管 + 验货'], ['timeout', '超时退款'], ['forfeiture', '违约罚没']]) {
      iron.append(checkField({
        id: `sandbox-iron-${key}`, label: `${label}（${cabinetRules[key]} 铜币）`, checked: draft.cabinet[key],
        disabled: locked || (!draft.cabinet.escrow && key !== 'escrow'),
        onChange: checked => {
          draft.cabinet = sealCabinet({ ...draft.cabinet, [key]: checked });
          replaceRules(`sandbox-iron-${key}`);
        },
      }));
    }
    iron.append(element('p', `每笔尝试共收 ${cabinetFee(draft.cabinet)} 铜币。`, 'finale-note'));
    const recording = marketSection('谁来记账');
    for (const [key, label, min, max, unit] of [
      ['reward', '每页报酬', 1, 10, '铜币'], ['penalty', '违规罚没', 0, 10, '铜币'],
      ['small', '小单确认', 1, 8, '页'], ['large', '大单确认', 1, 12, '页'],
    ]) {
      recording.append(rangeField({
        id: `sandbox-ledger-${key}`, label, min, max, unit, value: draft.consensus[key],
        disabled: locked || draft.ledger === 'ink', onChange: value => { draft.consensus[key] = value; },
      }));
    }
    recording.append(checkField({
      id: 'sandbox-work', label: '每份记账权缴纳真实成本', checked: draft.consensus.realCost,
      disabled: locked || draft.ledger === 'ink', onChange: checked => { draft.consensus.realCost = checked; },
    }));
    if (draft.ledger === 'ink') recording.append(element('p', '墨水账由一人登记，每季收一枚记账费。', 'finale-note'));
    groups.append(people, market, iron, recording);
    extra.append(intro, groups);
    refreshCounts();
    frame({
      title: current.shortLabel, lines: ['长老走远了。你低头一看，算盘还在手里。'],
      extra, controls: [submit],
    });
  }

  function observe(season) {
    through = season;
    marketRun();
    focus('sandbox-title');
  }

  function marketRun() {
    const shown = run.history.slice(0, through + 1);
    const at = shown.at(-1);
    const complete = through === draft.quarters;
    const block = element('div', '', 'sandbox-results');
    const metrics = element('div', '', 'finale-facts');
    metrics.append(element('p', `${through} / ${draft.quarters} 季 · 总财富 ${at.wealth} 铜币 · 冻结货 ${at.frozen} 件`));
    if (through) metrics.append(element('p', `本季经营净增 ${signed(at.gain)} 铜币 · 双方发货 ${percent(at.mutualRate)} · 新人入场本金累计 ${at.capitalInflow} 铜币`));
    const charts = element('div', '', 'sandbox-charts');
    charts.append(wealthChart(shown), countsChart('五种商人占比 · 季末人数', shown, headings, row => row.counts));
    block.append(metrics, charts);
    if (through) {
      const log = element('details', '', 'sandbox-log');
      log.open = true;
      log.append(element('summary', `第 ${through} 季的见闻`));
      const latest = element('ul');
      for (const event of at.events) latest.append(element('li', eventWords(event)));
      if (!at.events.length) latest.append(element('li', '柜门开了又合上。大家收拾好各自的摊位。'));
      log.append(latest);
      const archive = element('details', '', 'sandbox-log');
      archive.append(element('summary', '各季账目与见闻'), ledgerTable('逐季记录', ['季度', '财富', '经营净增', '冻结货', '双方发货'],
        shown.slice(1).map(row => [row.quarter, row.wealth, signed(row.gain), row.frozen, percent(row.mutualRate)])));
      const past = element('ol');
      for (const row of shown.slice(1)) {
        const lines = row.events.map(eventWords).join(' ');
        if (lines) past.append(element('li', `第 ${row.quarter} 季 · ${lines}`));
      }
      archive.append(past);
      block.append(log, archive);
    }
    frame({
      title: current.shortLabel, lines: [challenges[draft.scenario]], extra: block,
      controls: complete ? [next('看看集市走到了哪里 →')] : [
        button('推进一季度', () => observe(through + 1)),
        button(`看到第 ${draft.quarters} 季`, () => observe(draft.quarters)),
      ],
    });
  }

  function remodel() {
    run = null;
    through = 0;
    rewind(ruleIndex);
  }

  function endingPage() {
    if (!attempts.some(attempt => attempt.run === run)) {
      attempts.push({ scenario: draft.scenario, seed: draft.seed, run });
    }
    const final = run.history.at(-1);
    const outcome = Object.keys(endingTitles).indexOf(run.ending);
    const intro = run.passed === null ? [] : [run.passed ? '这一回，挑战过了。' : '还有一处没守住。你可以换一套规矩，再看同一个集市。'];
    const lines = [storyText(text['终-2'][outcome]), ...intro,
      `第 ${final.quarter} 季收摊时有 ${final.wealth} 铜币。扣除新商人带来的本金，经营财富 ${signed(run.operatingGain)} 铜币。`];
    const previous = attempts.filter(attempt => attempt.scenario === draft.scenario && attempt.seed === draft.seed);
    const extra = previous.length > 1 ? ledgerTable('同一个集市的历次结果', ['次数', '经营财富', '最后两季互相发货', '结局'],
      previous.map(({ run: attempt }, index) =>
        [index + 1, signed(attempt.operatingGain), percent(attempt.recent), endingTitles[attempt.ending]])) : null;
    frame({
      title: endingTitles[run.ending], lines, extra, backdrop: run.ending === 'prosper' ? 'spring' : 'return',
      controls: [next('走到雾里 →'), button('重新布置集市', remodel)],
    });
  }

  function render(page) {
    current = page;
    switch (page.kind) {
      case 'spring':
        frame({ title: page.shortLabel, lines: text['终-0'], backdrop: 'spring', controls: [next('摆上石台 →')] });
        break;
      case 'rules': rules(); break;
      case 'run': marketRun(); break;
      case 'ending': endingPage(); break;
      case 'epilogue':
        frame({
          title: page.shortLabel, lines: text['终-3'], backdrop: 'return',
          controls: [button('重新布置集市', remodel), button('回到封面', restartGame)],
        });
        break;
    }
    focus('sandbox-title');
  }
  return { pages, render };
}
