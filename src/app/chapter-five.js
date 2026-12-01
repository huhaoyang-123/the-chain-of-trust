import { manuscript as text } from '../content/finale.js';
import {
  brokerGrowth, isWinningStone, ledgerDefaults, recorderScores, recorders, recorderTypes, simulateRecorders,
  stoneRemainder, trialConsensus,
} from '../simulation/consensus.js';
import { button, element, image } from '../ui/noticeboard.js';
import { chartGuide } from '../ui/chart-guide.js';
import { checkField, choiceTray, countsChart, ledgerTable, percent, rangeField, signed, storyFrame, storyText, thresholdChart } from '../ui/finale.js';

const names = ['老算盘', '懒书生', '袖中人'];
const labels = [...names, '未入场'];
const strategyNotes = ['逐页核验，再公开交账。', '照抄前一页，能省工，但会漏验。', '先藏起写好的页，攒到领先再一起亮出。'];
const seatCounts = row => [...recorderTypes.map(type => row.counts[type]), row.counts.out];
const rulesCopy = [
  '每季从商人交易的 44 枚收益里给六页账付报酬。记账人要先备足两倍罚没额，钱袋轻的人便进不来。',
];
const reality = [
  '磨石比的是工作，验石只需代入一次。比特币按有效链的累计工作选账。等候更多确认能降低较弱一方从落后追上的可能。以太坊的权益证明还包括质押、加权投票和最终确定性。',
  '袖中人借先藏后亮争取额外报酬。游戏里的三分之一是试验设定，现实的自私挖矿研究还要考虑传播条件。这里的等待概率从既定落后页数算起。',
];

function scene(title, lines, next, backdrop) {
  return { kind: 'scene', shortLabel: title, title, lines, next, backdrop };
}

function step(kind, shortLabel) {
  return { kind, shortLabel };
}

const pages = [
  scene('记账先生的最后一页', text['5-0'].slice(0, 4), '等等记账先生 →', 'winter'),
  scene('洗净的笔', text['5-0'].slice(4), '听长老说磨石 →', 'winter'),
  step('puzzle', '磨石难，验石易'),
  step('people', '三种记账人'),
  step('rewards', '报酬与罚没'),
  step('threshold', '袖中人的拐点'),
  {
    ...scene('大庄家', text['5-5'].slice(0, 2), '试试单号上限 →', 'patron'),
    hint: '按现有规矩，第一季他手里有全镇一成的记账工作量。往后每季雇人，这个份额会变。「改写之夜」会逐季记下他实际掌握多少。',
  },
  step('names', '三个新面孔'),
  step('setup', '等多少页才算数'),
  step('race', '改写之夜'),
  step('result', '五季之后'),
  scene('现实对照', reality, '听听长老的话 →'),
  scene('长老的话', text['5-8'], '接过木箱 →', 'snow'),
  scene('长老递来的木箱', text['5-9'], '走进终章 →', 'winter'),
].map(page => ({ ...page, chapter: 5 }));
const setupIndex = pages.findIndex(page => page.kind === 'setup');

function keeperNote(last) {
  if (last.participants < 12) return storyText(text['5-3'][3]);
  if (last.merchantNet <= 0) return storyText(text['5-3'][2]);
  if (last.counts.honest > last.participants / 2) return storyText(text['5-3'][1]);
  if (last.counts.honest === 0 && last.counts.lazy > 0) return storyText(text['5-3'][0]);
  return '灯亮到半夜。有人还在验手里的那页，也有人把刚写好的牌子塞进袖子。';
}

function shareStory(share) {
  if (share > 0.5) return storyText(text['5-5'][4]);
  if (share >= 0.4) return storyText(text['5-5'][3]);
  return storyText(text['5-5'][share >= 0.2 ? 2 : 1]);
}

function forkPayment(key, won) {
  if (key === 'public') return won ? '付款页保留在正式账上' : '这张付款页随原账被替换';
  return won ? '正式账采用此页，大单付款被省略' : '这张省略付款的页未被采用';
}

function markConsensusStatus(status, outcome, preview) {
  const last = outcome.record.at(-1);
  const facts = [
    ['security', '末三季的大单都要保留付款'],
    ['smallOrders', `每季小单 ${outcome.smallCompleted}／12 笔，至少留下 10 笔`],
    ['activeSeats', `末季入场 ${last.participants} 席，至少 8 席`],
    ['honestShare', `末季老算盘 ${last.counts.honest}／${last.participants} 席，至少占一半`],
    ['merchantIncome', `末季商人每季净收益 ${signed(last.merchantNet)} 枚，须大于零`],
  ];
  const title = preview
    ? outcome.passed ? '满足要求，可以通关' : '未满足要求'
    : outcome.passed ? '已通关' : '未通关';
  status.dataset.result = outcome.passed ? 'pass' : 'fail';
  const list = element('ul', '', 'consensus-checks');
  for (const [key, detail] of facts) {
    const item = element('li', `${outcome.checks[key] ? '达标' : '未达标'} · ${detail}`);
    item.dataset.met = String(outcome.checks[key]);
    list.append(item);
  }
  status.replaceChildren(element('strong', title), list);
}

export function createChapterFive({ root, advance, rewind, focus }) {
  let current;
  let draft = { ...ledgerDefaults, reward: 1, penalty: 0 };
  let initialSelfish = 4;
  let winner = null;
  let verified = false;
  let tried = 0;
  let person = 0;
  let aliasDemo = false;
  let run = null;
  let through = 0;
  const thresholdGuide = {};

  const next = label => button(label, advance);
  const frame = options => storyFrame(root, 'ledger-title', options);

  function puzzle() {
    const block = element('div', '', 'finale-challenge');
    const state = element('p', tried === 0 ? '每磨一次，就往石上再记一个数。余数小于四才合格。' :
      `试了 ${tried} 次 · 石号 ${tried - 1} · 余数 ${stoneRemainder(tried - 1)} · ${winner === null ? '再小一些才合格' : verified ? '验算通过' : '已经命中，等你验算'}`);
    state.setAttribute('role', 'status');
    const formula = element('details', '', 'sandbox-log');
    formula.append(element('summary', '看看如何验算'), element('p', '石号平方乘 31，再加石号乘 43，最后加 13。总数除以 97，读余数。'));
    block.append(state, formula);
    function grind(untilHit, id) {
      do {
        if (isWinningStone(tried)) winner = tried;
        tried += 1;
      } while (untilHit && winner === null);
      puzzle();
      focus(winner === null ? id : 'verify-stone');
    }
    const controls = winner === null ? [
      button('试磨一石', () => grind(false, 'try-stone'), { id: 'try-stone', sound: 'grind' }),
      button('磨到命中', () => grind(true, 'grind-stone'), { id: 'grind-stone', sound: 'grind' }),
    ] : verified ? [next('看看做这门活的人 →')] : [
      button('验石', () => {
        verified = isWinningStone(winner);
        puzzle();
        focus('ledger-title');
      }, { id: 'verify-stone', sound: 'confirm' }),
    ];
    frame({ title: current.shortLabel, lines: text['5-1'], extra: block, controls });
  }

  function people() {
    const extra = element('div', '', 'finale-people');
    const keys = names.map((label, index) => ({ id: `scribe-${index}`, label }));
    extra.append(choiceTray(keys, keys[person].id, id => {
      person = keys.findIndex(key => key.id === id);
      people();
      focus(id);
    }));
    const profile = element('div', '', 'finale-profile');
    profile.append(image(['honest', 'lazy', 'sleeve'][person], '', 'five'),
      element('p', text['5-2'][person].replace(/^\*\*.*?\*\*：/, ''), 'chapter-prose'));
    extra.append(profile);
    frame({ title: current.shortLabel, extra, controls: [next('拨一拨报酬和罚没 →')] });
  }

  function rewardPanel(forAttack = false) {
    const extra = element('div');
    extra.id = forAttack ? 'consensus-preview-guide' : 'recorder-reward-guide';
    const workbench = element('div', '', 'finale-workbench');
    const fields = element('div', '', 'finale-fields');
    const report = element('div', '', 'finale-live');
    const preflight = element('div', '', 'feedback-note');
    preflight.setAttribute('role', 'status');
    const strategyKey = element('ul', '', 'recorder-key');
    names.forEach((name, index) => {
      const line = element('li');
      line.append(element('strong', name), document.createTextNode(` · ${strategyNotes[index]}`));
      strategyKey.append(line);
    });
    let guide;
    let preview;
    let last;
    let chart;
    let seatFacts;
    let smallOrders;
    let probabilities;
    const disabled = Boolean(run);
    const ranges = [
      { key: 'reward', label: '每页报酬', min: 1, max: 10, unit: '铜币' },
      { key: 'penalty', label: '违规罚没', min: 0, max: 10, unit: '铜币' },
    ];
    if (forAttack) ranges.push(
      { key: 'small', label: '小单确认', min: 1, max: 8, unit: '页' },
      { key: 'large', label: '大单确认', min: 1, max: 12, unit: '页' },
    );
    function draw(changed) {
      preview = forAttack ? run ?? trialConsensus(draft, initialSelfish) : null;
      const records = preview?.record ?? simulateRecorders(draft, initialSelfish);
      last = records.at(-1);
      chart = countsChart('每季记账席位', records, labels, seatCounts);
      seatFacts = element('p', `末季入场 ${last.participants}/${recorders} 人 · 前四席占 ${percent(last.concentration)} · 商人每季净收益 ${signed(last.merchantNet)} 铜币`, 'finale-facts');
      const panels = [
        chart, seatFacts, element('p', keeperNote(last), 'chapter-prose'),
      ];
      if (preview) {
        markConsensusStatus(preflight, preview, !run);
        smallOrders = element('p', `每季 12 笔小单里预计留下 ${preview.smallCompleted} 笔。`, 'finale-facts');
        probabilities = ledgerTable('各季大单改写概率', ['季度', '同一主人份额', '最终追过的概率'],
          preview.rounds.map(round => [`第 ${round.quarter} 季`, percent(round.share), percent(round.chance)]));
        if (changed === 'small') smallOrders.classList.add('metric-change');
        if (changed === 'large') probabilities.classList.add('show-probability-change');
        if (changed === 'realCost' || changed === 'penalty') probabilities.classList.add('show-share-change');
        panels.push(smallOrders, probabilities);
      }
      if (!preview && changed) (changed === 'reward' ? seatFacts : chart).classList.add('metric-change');
      report.replaceChildren(...panels);
      guide?.update();
    }
    for (const { key, ...spec } of ranges) {
      fields.append(rangeField({
        ...spec, id: `ledger-${key}`, value: draft[key], disabled,
        onChange: value => { draft[key] = value; draw(key); },
      }));
    }
    if (forAttack) {
      fields.append(checkField({
        id: 'backed-work', label: '每份记账权缴纳真实成本', checked: draft.realCost, disabled,
        onChange: checked => { draft.realCost = checked; draw('realCost'); },
      }), checkField({
        id: 'alias-cap', label: '单号最多占两成', checked: draft.cap, disabled,
        onChange: checked => { draft.cap = checked; draw('cap'); },
      }));
    }
    if (forAttack) fields.append(preflight);
    else extra.append(strategyKey);
    workbench.append(fields, report);
    extra.append(workbench);
    draw();
    guide = chartGuide(extra, forAttack ? [
      { target: () => probabilities, text: () => {
        const lastRound = preview.rounds.at(-1);
        return `先读「同一主人份额」一列。第 5 季，大庄家手里有 ${percent(lastRound.share)} 的记账工作量。拆成几个名字仍归同一个人，给每份工作加真实成本才可能改动这一列。`;
      } },
      { target: () => probabilities, text: () => `大单要等 ${draft.large} 页。份额低于一半时，多等几页会让对方更难从后面追上；达到一半时，本实验中最终追过的概率仍是 100%。` },
      { target: () => smallOrders, text: () => `小单要等 ${draft.small} 页，每季预计留下 ${preview.smallCompleted} 笔。至少要留下 10 笔，且末三季的大单要守住。再到滑杆旁核对名额、老算盘占比和商人净收益。` },
    ] : [
      { target: () => fields, anchor: () => workbench, text: () => `先看谁能进场。罚没设为 ${draft.penalty} 枚，记账保证金就是 ${draft.penalty * 2} 枚，拿不出保证金的人留在场外。` },
      { target: () => chart, text: () => `沿季度读色块，图例就是刚见过的三种人。末季有 ${last.participants} 人入场、${last.counts.out} 人留在场外，前四席占 ${percent(last.concentration)}。` },
      { target: () => seatFacts, text: () => `每页报酬 ${draft.reward} 枚。有人记账时，一季六页共付 ${draft.reward * 6} 枚，商人每季记账后净收益是 ${signed(last.merchantNet)} 枚。` },
    ]);
    return extra;
  }

  function threshold() {
    const extra = element('div', '', 'finale-challenge');
    extra.id = 'sleeve-threshold-guide';
    const report = element('div', '', 'finale-live');
    const picks = [{ id: 'four-sleeves', label: '从四席开场' }, { id: 'eight-sleeves', label: '从八席开场' }];
    function select(id) {
      initialSelfish = id === 'four-sleeves' ? 4 : 8;
      threshold();
      focus(id);
    }
    const comparison = [7, 8, 12].map(count => {
      const score = recorderScores(draft, count / recorders);
      return [`${count}/${recorders} 席`, score.honest.toFixed(2), score.sleeve.toFixed(2),
        (score.sleeve - score.honest).toFixed(2)];
    });
    const difference = Array.from({ length: 17 }, (_, count) => {
      const score = recorderScores(draft, count / recorders);
      return score.sleeve - score.honest;
    });
    const line = thresholdChart(difference, 8);
    const scores = ledgerTable('固定报酬与罚没 · 每页预期净收益', ['袖中人席位', '老算盘', '袖中人', '袖中人多赚'], comparison);
    const record = simulateRecorders(draft, initialSelfish);
    const seats = countsChart('同一组规则从不同人数起步', record, labels, seatCounts);
    const start = record[0].counts.sleeve;
    const finish = record.at(-1).counts.sleeve;
    report.append(line, scores, seats);
    extra.append(choiceTray(picks, picks[initialSelfish === 4 ? 0 : 1].id, run ? () => {} : select), report);
    if (run) for (const control of extra.querySelectorAll('button')) control.disabled = true;
    chartGuide(extra, [
      { target: () => line, text: () => '横轴是 24 席都入场时袖中人的人数，纵轴是袖中人每页比老算盘多赚多少。虚线标出本实验设的三分之一拐点。' },
      { target: () => scores, text: () => `保持报酬与罚没不变，从 7 席到 8 席，袖中人比老算盘每页多赚的差额从 ${signed(difference[7].toFixed(2))} 变为 ${signed(difference[8].toFixed(2))} 枚。跨过三分之一，藏下的账更容易成批亮出来。` },
      { target: () => seats, text: () => `现在从 ${initialSelfish} 个候选名额开场，保证金筛过后实有 ${start} 位袖中人，到末季变为 ${finish} 位。只换四席或八席开场，就能对照同一套规则下的人数变化。` },
    ], thresholdGuide);
    frame({
      title: current.shortLabel, lines: text['5-4'].slice(0, 1).concat(
        '长老把第八根木签放进袖里。三分之一是这次试验的拐点。你可以换一个开场人数，看看它会怎样长下去。'),
      extra, controls: [next('看看谁在多雇人 →')],
    });
  }

  function namesPage() {
    const controls = [];
    if (!aliasDemo) controls.push(button('立下两成上限', () => {
      aliasDemo = true;
      if (!run) draft.cap = true;
      namesPage();
      focus('ledger-title');
    }));
    else controls.push(next('给不同买卖定页数 →'));
    const lines = aliasDemo ? text['5-7'] :
      ['长老拿木炭划下一道线。每个名字至多拿两成记账权，他等了三天，想看那道线能拦下谁。'];
    const extra = aliasDemo ? ledgerTable('登记簿上三个名字 · 同一主人', ['名字', '份额'],
      [['新号码甲', '17%'], ['新号码乙', '17%'], ['新号码丙', '17%'], ['合并', '51%']]) : null;
    frame({ title: current.shortLabel, lines, extra, controls });
  }

  function expose(target) {
    through = target;
    race();
    focus('ledger-title');
  }

  function forkCards(round) {
    const group = element('section', '', 'finale-forks');
    group.setAttribute('aria-label', '两条有效账');
    for (const [key, heading, chain] of [
      ['public', '公开账', round.publicPages], ['private', '私下账', round.privatePages],
    ]) {
      const card = element('div', '', 'finale-branch');
      card.dataset.winner = String(key === (round.success ? 'private' : 'public'));
      const won = card.dataset.winner === 'true';
      card.append(element('h3', `${heading} · ${chain.length} 页${won ? ' · 采用' : ''}`),
        element('p', forkPayment(key, won)));
      const strip = element('ol', '', 'finale-pages');
      for (const [index, page] of chain.entries()) {
        const leaf = element('li', index === 1 ? (key === 'public' ? '款' : '空') : String(index + 1));
        leaf.title = page.content;
        if (index === 1) leaf.setAttribute('aria-label', forkPayment(key, won));
        strip.append(leaf);
      }
      card.append(strip);
      group.append(card);
    }
    return group;
  }

  function race() {
    const round = run.rounds[through - 1];
    const lines = round ? [shareStory(round.share), round.success ? storyText(text['5-6'][5]) :
      '长老先验了两摞账。大庄家那一摞还短一页，铁柜的那笔款仍留在原处。雪打在袖口，没人伸手拍掉。'] :
      text['5-6'].slice(0, 2);
    const extra = element('div', '', 'finale-challenge');
    if (round) {
      extra.append(element('p', `第 ${round.quarter} 季 · 同一主人占 ${percent(round.share)} · 改写概率 ${percent(round.chance)} · ${round.success ? '付款撤回' : '付款保留'}`, 'finale-facts'));
      if (round.names > 1) extra.append(element('p', `名下拆成 ${round.names} 个号码，每个 ${percent(round.sharePerName)}。`, 'finale-facts'));
      extra.append(forkCards(round));
    }
    const controls = through === brokerGrowth.length ? [next('合上五季账本 →')] : [
      button(through ? '公布下一季的两摞账' : '公布第一季的两摞账', () => expose(through + 1)),
      button('看完五季', () => expose(brokerGrowth.length)),
    ];
    frame({ title: current.shortLabel, lines, backdrop: through ? null : 'snow', extra, controls });
  }

  function resultPage() {
    const extra = element('div', '', 'finale-challenge');
    const status = element('div', '', 'feedback-note');
    markConsensusStatus(status, run, false);
    extra.append(status);
    extra.append(ledgerTable('这次五季的付款记录', ['季度', '庄家份额', '结算'], run.rounds.map(round =>
      [`第 ${round.quarter} 季`, percent(round.share), round.success ? '撤回' : '保留'])));
    const lines = [
      run.secure ? '末三季的钱安稳地留在账上。' : '末三季里，有人拿着已经划掉的那页回来讨说法。',
      `每季 12 笔小单里留下了 ${run.smallCompleted} 笔，记账席位${run.stable ? '足以继续' : '还撑不住'}。`,
    ];
    const controls = [button('重定记账规矩', () => {
      run = null;
      through = 0;
      rewind(setupIndex);
    })];
    if (run.passed) controls.push(next('读记账的现实对照 →'));
    frame({ title: run.passed ? '这回，账守住了' : current.shortLabel, lines, extra, controls });
  }

  function render(page) {
    if (page !== current) thresholdGuide.index = -1;
    current = page;
    switch (page.kind) {
      case 'puzzle': puzzle(); break;
      case 'people': people(); break;
      case 'rewards':
        frame({ title: page.shortLabel, lines: rulesCopy, extra: rewardPanel(), controls: [next('试试袖中人的拐点 →')] });
        break;
      case 'threshold': threshold(); break;
      case 'names': namesPage(); break;
      case 'setup':
        frame({
          title: page.shortLabel,
          lines: ['小单等得久会有人走。大单多等几页，得看追账的人手里有多少力气。'],
          extra: rewardPanel(true),
          controls: [button(run ? '回看改写之夜 →' : '按这套规矩开账 →', () => {
            if (!run) run = trialConsensus(draft, initialSelfish);
            advance();
          })],
        });
        break;
      case 'race': race(); break;
      case 'result': resultPage(); break;
      default: frame({ ...page, extra: page.hint ? element('p', page.hint, 'feedback-note') : undefined, controls: [next(page.next)] });
    }
    focus('ledger-title');
  }
  return { pages, render };
}
