import { manuscript as text } from '../content/finale.js';
import { cabinetFee, cabinetRules, sealCabinet } from '../simulation/cabinet.js';
import { runSandbox, sandboxSettings, scenarios } from '../simulation/sandbox.js';
import { button, element } from '../ui/noticeboard.js';
import { chartGuide } from '../ui/chart-guide.js';
import { checkField, countsChart, ledgerTable, percent, rangeField, signed, storyFrame, storyText, wealthChart } from '../ui/finale.js';

const headings = ['老好人', '骗子', '以牙还牙', '记仇者', '换马甲者'];
const challenges = {
  free: '分好二十位商人，再把规矩一样一样摆到石台上。',
  cheats: '十个骗子已经进集市。六季后经营财富须净增至少十八枚，最后两季平均互相发货率须达到三成。',
  broker: '大庄家开市握有四成七的份额。保留封印账，守住第二、第四、第六季的大单，并让经营财富增长。',
  goods: '总有人把另一头晾到天黑。六季内至少实际退回一件逾时货，结算时柜里没有冻结的货，经营财富还得增加。',
};
const endingTitles = { prosper: '集市繁荣', quiet: '集市萧条', collapse: '集市崩溃' };
// 三种结局各用一张独立画面：春日集市、雪夜仍在交货的空市、冰封的石台。
// 尾声仍用 return.webp（背木箱的人走进雾里），与浏览器测试保持一致。
const endingBackdrops = { prosper: 'spring', quiet: 'snow', collapse: 'winter' };
const endingSeals = { prosper: '通关', quiet: '收摊', collapse: '终局' };
// 结局收集进度：跨会话记住玩家见过的结局，鼓励换策略再玩一局
const endingOrder = Object.keys(endingTitles);
const endingStoreKey = 'the-chain-of-trust:endings';
function unlockedEndings() {
  try {
    const stored = JSON.parse(localStorage.getItem(endingStoreKey) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter(key => endingOrder.includes(key)) : []);
  } catch {
    return new Set();
  }
}
function rememberEnding(ending) {
  const seen = unlockedEndings();
  seen.add(ending);
  try { localStorage.setItem(endingStoreKey, JSON.stringify([...seen])); } catch { /* 隐私模式下忽略 */ }
  return seen;
}
const eventGuide = {
  refund: '留意退回的货。托管时写下的时限在这里起了作用，日落后原主能把货取回。',
  held: '留意留下的货。另一包没来，眼下的规则也没给这批货一个退回的时限。',
  rewrite: '两摞账比过以后，原先的大单付款页被替换。这笔撤回会计入本季经营结果。',
  defended: '两摞账比过以后，原来的大单付款页仍被采用。这次没有发生撤款损失。',
  newcomers: '新面孔把原本就在钱袋里的钱带进集市。曲线把这笔钱记入总财富，经营净增会扣掉它。',
  aliases: '换名后新木牌上没有红格。观察开户押金和查旧账的规则，能不能留住旧名字的约束。',
  wait: '等页数会影响有多少小单肯上石台。本季已有买卖因等待太久而离开。',
  losses: '留意一边给货、另一边给石头的买卖。这些尝试有一方发货，可是没有计入双方发货。',
  compensation: '押金从换名者的钱袋赔给对方。这是两只钱袋之间的转移，合起来没有添出新的财富。',
  ink: '旧账上的一格被重写。再遇见这个名字时，依记录行事的人会读到改过后的记录。',
  sleeve: '此时袖中人的席位已达到这场试验的拐点。他们私藏账页能取得额外报酬。',
  plenty: '本季双方发货踊跃，经营财富也增加了。可以往下翻看哪季还能维持。',
  quiet: '本季双方发货很少，经营财富也没有增加。把两项一起看，可以判断这季的买卖有多冷清。',
};
const pages = [
  { kind: 'spring', shortLabel: '开春' },
  { kind: 'rules', shortLabel: '你来布置集市' },
  { kind: 'run', shortLabel: '集市的季度账' },
  { kind: 'ending', shortLabel: '集市的结局' },
  { kind: 'epilogue', shortLabel: '尾声' },
].map(page => ({ ...page, chapter: 6 }));
const ruleIndex = pages.findIndex(page => page.kind === 'rules');

function endingReason(run) {
  const { tradeCollapsed, wealthCollapsed, tradeActive, profitable, noFrozenGoods } = run.endingChecks;
  const recent = percent(run.recent);
  const gain = signed(run.operatingGain);
  const frozen = run.history.at(-1).frozen;
  if (run.ending === 'prosper') return `经营财富净增 ${gain} 枚，末两季平均互相发货率为 ${recent}，收摊时柜里没有冻货。`;
  if (run.ending === 'collapse') {
    const reasons = [];
    if (tradeCollapsed) reasons.push(`末两季平均互相发货率为 ${recent}，低于一成半`);
    if (wealthCollapsed) reasons.push('经营亏损达到开市本金的一半');
    return `${reasons.join('，')}。`;
  }
  const reasons = [];
  if (!tradeActive) reasons.push(`末两季平均互相发货率为 ${recent}，还没到四成半`);
  if (!profitable) reasons.push(`经营财富未增长（${gain} 枚）`);
  if (!noFrozenGoods) reasons.push(`收摊时还有 ${frozen} 件冻货`);
  return `${reasons.join('，')}。`;
}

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
  const marketGuide = {};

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
    if (!fixed) intro.append(element('p', '可以用现成规矩先开一次市。再改一条，沿用配对种子，对照同一集市的两份账。', 'feedback-note'));
    const groups = element('div', '', 'sandbox-groups');
    const people = marketSection('布置摊位');
    if (!fixed) people.append(element('p', '加一种商人时，从别处减去同样的人数。总共放 20 人。', 'finale-note'));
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
    if (draft.scenario === 'cheats') market.append(element('p', '从这里试起。先想想谁能查到旧记录、骗子换名字要付多少，再看发货率有没有起色。', 'feedback-note'));
    market.append(selectField('sandbox-ledger', '账本', [['ink', '普通墨水'], ['seal', '封印牌']], draft.ledger, locked,
      value => { draft.ledger = value; replaceRules('sandbox-ledger'); }));
    market.append(rangeField({
      id: 'sandbox-deposit', label: '开户押金', min: 0, max: 10, value: draft.deposit, unit: '铜币', disabled: locked,
      onChange: value => { draft.deposit = value; },
    }), element('p', '新开户的人须拿得出押金。查到换名行骗，押金赔给对方。', 'finale-note'));
    const iron = marketSection('铁柜');
    if (draft.scenario === 'goods') iron.append(element('p', '从这里试起。让铁柜先托管货物，再给等不到另一包的货定个退回时限。', 'feedback-note'));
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
    iron.append(element('p', `${!draft.cabinet.escrow ? '先开托管验货，才可加退款或罚没。' : ''}每笔尝试共收 ${cabinetFee(draft.cabinet)} 铜币。`, 'finale-note'));
    const recording = marketSection('谁来记账');
    if (draft.scenario === 'broker') recording.append(element('p', '从这里试起。先用封印牌，再试记账权的真实成本与大单确认页数。', 'feedback-note'));
    else if (!fixed) recording.append(element('p', '封印牌启用后，记账报酬与大小单的确认页数才会影响这场推演。', 'finale-note'));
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
    block.id = 'sandbox-market-guide';
    const metrics = element('div', '', 'finale-facts');
    metrics.append(element('p', `${through} / ${draft.quarters} 季 · 总财富 ${at.wealth} 铜币 · 冻结货 ${at.frozen} 件`));
    if (through) metrics.append(element('p', `本季经营净增 ${signed(at.gain)} 铜币 · 双方发货 ${percent(at.mutualRate)} · 新人入场本金累计 ${at.capitalInflow} 铜币`, 'metric-change'));
    const charts = element('div', '', 'sandbox-charts');
    const wealth = wealthChart(shown);
    charts.append(wealth, countsChart('五种商人占比 · 季末人数', shown, headings, row => row.counts));
    block.append(metrics, charts);
    let log;
    let focusEvent;
    const featured = Object.keys(eventGuide).map(type => at.events.find(event => event.type === type)).find(Boolean);
    if (through) {
      log = element('details', '', 'sandbox-log');
      log.open = true;
      log.append(element('summary', `第 ${through} 季的见闻`));
      const latest = element('ul');
      for (const event of at.events) {
        const entry = element('li', eventWords(event));
        if (event === featured) focusEvent = entry;
        latest.append(entry);
      }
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
    chartGuide(block, [
      { target: () => wealth, anchor: () => charts, text: () => through
        ? `曲线记总财富，今天是 ${at.wealth} 枚。里面含着新商人至今带来的 ${at.capitalInflow} 枚本金；看经营赚了多少时，要扣掉这笔本金。`
        : `开市时总财富是 ${at.wealth} 枚。新商人随后带来的本金会单独登记。` },
      { target: () => metrics, text: () => through
        ? `本季扣掉新来的本金后，经营净增 ${signed(at.gain)} 枚。双方都出货的交易占本季尝试的 ${percent(at.mutualRate)}。一个看钱袋，一个看有多少笔买卖互相发货。`
        : '推进一季后，账上会同时记经营净增和双方发货率。前者计算净赚多少，后者记录有多少尝试是双方都出货。' },
      { target: () => {
        if (log) log.open = true;
        return focusEvent ?? log ?? metrics;
      }, anchor: () => log ?? metrics, text: () => featured ? eventGuide[featured.type]
        : '这里会随着推进显示本季见闻。注意货物有没有退回，以及大单付款有没有留在正式账上。' },
    ], marketGuide);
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

  function endingSeal(ending, passed) {
    const seal = element('div', '', 'ending-seal');
    seal.dataset.ending = ending;
    seal.setAttribute('aria-label', `通关印记 · ${endingTitles[ending]}`);
    seal.append(element('span', endingSeals[ending], 'ending-seal-word'));
    seal.append(element('span', endingTitles[ending], 'ending-seal-title'));
    if (passed !== null) {
      const ribbon = element('span', passed ? '挑战达成' : '挑战未达成', 'ending-seal-ribbon');
      ribbon.dataset.result = passed ? 'pass' : 'fail';
      seal.append(ribbon);
    }
    return seal;
  }

  function endingSettlement(final, lastRun) {
    const card = element('section', '', 'ending-settlement');
    card.setAttribute('aria-label', '结局结算');
    card.append(element('p', '收摊结算', 'ending-settlement-title'));
    const facts = element('dl', '', 'ending-settlement-facts');
    const rows = [
      ['集市结局', endingTitles[run.ending], null],
      ['经营财富', `${signed(run.operatingGain)} 铜币`, lastRun ? run.operatingGain - lastRun.operatingGain : null],
      ['末两季发货率', percent(run.recent), lastRun ? run.recent - lastRun.recent : null],
      ['收摊总财富', `${final.wealth} 铜币`, null],
      ['冻结货', `${final.frozen} 件`, null],
    ];
    for (const [label, value, delta] of rows) {
      const pair = element('div');
      const valueNode = element('dd', '', 'settlement-value');
      valueNode.append(document.createTextNode(value));
      if (delta !== null) {
        const trend = element('span', `较上局 ${delta > 0 ? '↑' : delta < 0 ? '↓' : '—'} ${delta === 0 ? '持平' :
          label === '末两季发货率' ? percent(Math.abs(delta)) : `${Math.abs(delta)} 铜币`}`, 'settlement-delta');
        trend.dataset.dir = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
        valueNode.append(trend);
      }
      pair.append(element('dt', label), valueNode);
      facts.append(pair);
    }
    card.append(facts);
    return card;
  }

  function endingProgress(seen) {
    const card = element('section', '', 'ending-progress');
    card.setAttribute('aria-label', '结局收集进度');
    const title = element('p', '结局收集', 'ending-progress-title');
    title.append(element('span', `${seen.size}/${endingOrder.length}`, 'ending-progress-count'));
    card.append(title);
    const row = element('div', '', 'ending-progress-row');
    for (const key of endingOrder) {
      const chip = element('span', seen.has(key) ? endingTitles[key] : '未解锁', 'ending-chip');
      chip.dataset.ending = key;
      chip.dataset.unlocked = seen.has(key) ? 'yes' : 'no';
      row.append(chip);
    }
    card.append(row);
    card.append(element('p', seen.size < endingOrder.length
      ? '还有结局没见过：换个商人组合或规则，再摆一次石台。'
      : '三种结局都走过了。石台上的每场天气，你都见过。', 'ending-progress-hint'));
    return card;
  }

  function endingPage() {
    if (!attempts.some(attempt => attempt.run === run)) {
      attempts.push({ scenario: draft.scenario, seed: draft.seed, run });
    }
    const seen = rememberEnding(run.ending);
    const final = run.history.at(-1);
    const outcome = endingOrder.indexOf(run.ending);
    const lines = [storyText(text['终-2'][outcome]),
      `第 ${final.quarter} 季收摊时有 ${final.wealth} 铜币。扣除新商人带来的本金，经营财富 ${signed(run.operatingGain)} 铜币。`];
    const previous = attempts.filter(attempt => attempt.scenario === draft.scenario && attempt.seed === draft.seed);
    const extra = element('div');
    extra.append(element('p', endingReason(run), 'feedback-note'));
    if (run.passed !== null) {
      const challengeResult = element('p', run.passed ? '本场挑战已达成' : '本场挑战未达成', 'feedback-note');
      challengeResult.dataset.result = run.passed ? 'pass' : 'fail';
      extra.append(challengeResult);
    }
    extra.append(endingProgress(seen));
    extra.append(endingSettlement(final, previous.length > 1 ? previous.at(-2).run : null));
    if (previous.length > 1) extra.append(ledgerTable('同一个集市的历次结果', ['次数', '经营财富', '最后两季互相发货', '结局'],
      previous.map(({ run: attempt }, index) =>
        [index + 1, signed(attempt.operatingGain), percent(attempt.recent), endingTitles[attempt.ending]])));
    frame({
      title: endingTitles[run.ending], lines, extra, backdrop: endingBackdrops[run.ending],
      stageOverlay: endingSeal(run.ending, run.passed),
      controls: [next('走到雾里 →'), button('重新布置集市', remodel)],
    });
  }

  function render(page) {
    if (page !== current) marketGuide.index = -1;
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
