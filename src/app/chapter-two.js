import {
  arrival, beginNoticeMarket, clerk, comparisonConfig, crowdReaction, inkStory, meetingLines,
  merchants, noticeMarks, reality, resultLine, sealEffect, sealStory, seasonStory, summer,
} from '../content/level-two.js';
import { PLAYER_ID } from '../content/prototype.js';
import { advanceQuarter, createMarket, settleTrade } from '../simulation/market.js';
import { advanceSeal, inspectSeal, sealDemo } from '../simulation/seal.js';
import { SHIP, STONE } from '../simulation/trade.js';
import { initialMetrics } from '../ui/observatory.js';
import { chartGuide } from '../ui/chart-guide.js';
import { markTradeChoice, formatWalletDelta } from '../ui/motion.js';
import { button, compareMarkets, element, marketScene, publicBoard, showSeals } from '../ui/noticeboard.js';

const LAST_SEASON = 4;
const names = [{ id: PLAYER_ID, name: '你' }, ...merchants];
const coinChange = value => value > 0 ? `+${value}` : String(value).replace('-', '−');

function paper(title, lines, next, scene, character) {
  return { kind: 'paper', title, shortLabel: title, lines, next, scene, character };
}

function makePages(lineup) {
  return [
    paper('第二章：公示牌', arrival.slice(0, 2), '听长老说 →', 'rain'),
    paper('绿格与红格', arrival.slice(2, 5), '看看牌面 →', 'rain', 'elder'),
    { ...paper('第一次看公示牌', arrival.slice(5), '看看谁在记账 →', 'day'), showBoard: true },
    paper('记账先生', clerk, '走到石台 →', 'day', 'clerk'),
    ...lineup.flatMap((merchant, round) => [
      { kind: 'trade', merchant, round, shortLabel: `第 ${round + 1} 笔 · 查记录`, caption: merchant.name },
      { kind: 'result', merchant, round, shortLabel: `第 ${round + 1} 笔 · 揭晓`, caption: '包裹揭晓' },
    ]),
    paper('再拨一次算盘', seasonStory.slice(0, 1), '推演两个集市 →', 'day', 'elder'),
    { kind: 'comparison', shortLabel: '两种记录的集市' },
    { ...paper('比头一回多了好些', seasonStory.slice(5), '等夜色降下 →', 'day', 'elder'), comparisonSummary: true },
    paper('深夜的账簿', inkStory.slice(0, 2), '走到账簿前 →', 'night'),
    { kind: 'ink', shortLabel: '普通墨水' },
    { kind: 'ink-result', shortLabel: '合上账簿' },
    paper('次日清晨', inkStory.slice(7, 8), '听听长老怎么说 →', 'morning'),
    paper('墨水写的账', inkStory.slice(8), '看看长老的新办法 →', 'morning', 'elder'),
    paper('封印牌', sealStory.slice(0, 2), '看看印纹怎样相接 →', 'morning', 'elder'),
    paper('一条压着一条', sealStory.slice(2), '翻看封印牌 →', 'morning'),
    { kind: 'seal', shortLabel: '试着改一条' },
    paper('断印传到牌尾', sealEffect.slice(2), '现实对照 →', 'morning', 'elder'),
    paper('现实对照', [reality, '还可以把一枚末印独立保存。若有人把整串封印都重算一遍，就把新的末印与手里这枚对照。'], '回到夏初的集市 →'),
    { kind: 'summer', shortLabel: '夏天的第一阵热风' },
  ].map(page => ({ ...page, chapter: 2 }));
}

function rowsFor(market, selfMoves) {
  return names.map(({ id, name }) => ({
    id, name, moves: id === PLAYER_ID && selfMoves ? selfMoves : noticeMarks(market, id),
  }));
}

function openComparison() {
  return [false, true].map(publicHistory => {
    const market = createMarket({ ...comparisonConfig, publicHistory });
    return { market, records: [initialMetrics(market)] };
  });
}

export function createChapterTwo({ root, random, advance, restart, focus, isActive }) {
  const opening = beginNoticeMarket(random);
  const pages = makePages(opening.lineup);
  let market = opening.market;
  const transactions = [];
  let comparison = openComparison();
  const comparisonGuide = {};
  let inkChoice = null;
  let seal;
  let sealAnalysis;
  let checking = false;
  let sealError = false;
  let current;
  let historical = false;

  function frame({ title, lines, scene, character, event, board, extra, controls, tradeWallet, walletDelta }) {
    const nodes = [];
    if (scene || board) {
      const vista = element('div', '', board && scene ? 'notice-vista with-board' : 'notice-vista');
      if (scene) {
        vista.append(marketScene({ scene, character, event }));
      }
      if (board) vista.append(board);
      nodes.push(vista);
    }
    const article = element('article', '', 'paper chapter-paper');
    const header = element('header', '', 'chapter-paper-head');
    const heading = element('h2', title);
    heading.id = 'notice-title';
    heading.tabIndex = -1;
    header.append(heading);
    if (tradeWallet !== undefined) {
      const purse = element('p', `${tradeWallet} 铜币`, 'notice-wallet');
      const purseGroup = element('div', '', 'notice-wallet-group');
      purseGroup.append(purse);
      if (walletDelta !== undefined) purseGroup.append(element('span', formatWalletDelta(walletDelta), 'wallet-delta'));
      header.append(purseGroup);
    }
    article.append(header);
    for (const line of lines) {
      if (line) article.append(element('p', line, 'chapter-prose'));
    }
    if (extra) article.append(extra);
    const actions = element('div', '', 'chapter-actions');
    actions.append(...controls);
    article.append(actions);
    nodes.push(article);
    root.replaceChildren(...nodes);
  }

  const next = label => button(label, advance);

  async function choose(page, move, control) {
    const { merchant, round } = page;
    if (!isActive() || current !== page || transactions[round]) return;
    const before = market;
    const settled = settleTrade(before, PLAYER_ID, merchant.id, move);
    market = settled.market;
    transactions[round] = { before, market, event: settled.event };
    markTradeChoice(control.parentElement, control);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && typeof control.animate === 'function') {
      await control.animate([{ opacity: .76 }, { opacity: 1 }], { duration: 250 }).finished.catch(() => {});
    }
    if (isActive() && current === page && control.isConnected) advance();
  }

  function tradePage(page) {
    const { merchant, round } = page;
    const result = page.kind === 'result';
    const saved = transactions[round];
    const snapshot = result ? saved.market : saved?.before ?? market;
    const view = {
      title: `第 ${round + 1} 笔 · ${merchant.name}`,
      scene: 'trade', character: merchant.id,
      board: publicBoard(rowsFor(snapshot), merchant.id),
      tradeWallet: snapshot.agents[0].wallet,
    };
    if (!result) {
      frame({
        ...view,
        lines: [crowdReaction(noticeMarks(snapshot, PLAYER_ID)), ...meetingLines(merchant, snapshot)],
        controls: saved ? [next('查看揭晓 →')] : [
          button('发货', event => choose(page, SHIP, event.currentTarget), { sound: 'goods' }),
          button('发石头', event => choose(page, STONE, event.currentTarget), { sound: 'stone' }),
        ],
      });
      return;
    }
    const { event } = saved;
    const [player, other] = event.traders;
    const shown = { ...event, traders: [player, { ...other, cargoImage: merchant.cargoImage }] };
    const discovery = other.move === SHIP ? merchant.cargo : '石头';
    const payment = element('p', `你选择了${player.move === SHIP ? '发货' : '发石头'}。包裹里是${discovery}。你 ${coinChange(player.delta)} 铜币，对方 ${coinChange(other.delta)} 铜币。双方各添了一格。`, 'trade-result');
    payment.setAttribute('role', 'status');
    frame({
      ...view,
      event: shown,
      walletDelta: player.delta,
      lines: [
        resultLine(merchant, event),
        ...(round === opening.lineup.length - 1 && player.move === SHIP
          ? [crowdReaction(noticeMarks(snapshot, PLAYER_ID))] : []),
      ],
      extra: payment,
      controls: [next(round === 5 ? '听长老推演 →' : '下一位 →')],
    });
  }

  function runComparison(to) {
    if (current.kind !== 'comparison' || historical) return;
    for (const side of comparison) {
      while (side.market.quarter < to) {
        const result = advanceQuarter(side.market);
        side.market = result.market;
        side.records.push(result.metrics);
      }
    }
    paint();
    if (comparison[0].market.quarter === LAST_SEASON) focus('finish-comparison');
    else focus('comparison-step');
  }

  function comparisonPage() {
    const quarter = comparison[0].market.quarter;
    const finished = quarter === LAST_SEASON;
    const currentNote = quarter
      ? seasonStory[quarter].replace(/^\*\*(第 . 季)\*\*：/, '$1 · ')
      : '两个集市各有 20 人。开局和每轮配对相同，区别在于能看见哪一段交易记录。';
    const [privateSide, publicSide] = comparison.map(side => side.records);
    const view = compareMarkets(privateSide, publicSide);
    chartGuide(view.block, [
      { target: () => view.change, text: () => '两边各有 20 人，开市时策略人数相同，每轮配对也相同。推进一季，比较同一季的成绩。' },
      { target: () => view.comparison, text: () => '想象一个从未和你交易的人。私下记录里，你手里没有他的记录；公示牌上，却能看见他上次给别人的是货还是石头。会参考记录的商人就可能改换这一笔的选择。' },
      { target: () => view.change, text: () => quarter
        ? `这里把两边的第 ${quarter} 季对齐了。先比这一季出手时有多少次发货，再看季末模仿之后，哪一类人数动得最多。`
        : '推进第一季后，这里会报出两边发货率的差，以及人数变化最大的一类商人。下方账页保留每季的数据。' },
    ], comparisonGuide);
    frame({
      title: '两种记录的集市',
      lines: [currentNote],
      extra: view.block,
      controls: [
        button('下一季度', () => runComparison(quarter + 1), { id: 'comparison-step', disabled: historical || finished }),
        button('快进到第四季', () => runComparison(LAST_SEASON), { disabled: historical || finished }),
        button('重置对照', () => { comparison = openComparison(); paint(); focus('comparison-step'); },
          { disabled: !quarter || historical }),
        ...(finished ? [button('合上季账 →', advance, { id: 'finish-comparison' })] : []),
      ],
    });
  }

  function inkPage(result) {
    const marks = noticeMarks(market, PLAYER_ID);
    const hasRed = marks.includes(STONE);
    const altered = result && inkChoice === 'edit';
    let lines = inkStory.slice(2, 5);
    if (!hasRed) {
      lines = ['你悄悄走近，翻到自己那一页。名字底下，一个红格也没有。', ...lines.slice(1)];
    }
    if (result) lines = [inkStory[altered ? 5 : 6]];
    function chooseInk(choice) {
      if (inkChoice !== null) return;
      inkChoice = choice;
      advance();
    }
    const controls = result || inkChoice
      ? [next(result ? '等到天亮 →' : '回看选择 →')]
      : [
        button('刮掉红格，改成绿色', () => chooseInk('edit'), { disabled: !hasRed }),
        button('不动它，悄悄离开', () => chooseInk('leave')),
      ];
    frame({
      title: result ? '合上账簿' : '普通墨水', lines, scene: 'night',
      board: publicBoard([{ id: PLAYER_ID, name: '你', moves: altered ? marks.map(() => SHIP) : marks }],
        PLAYER_ID, '簿子上的一行'),
      controls,
    });
  }

  async function computeSeals(initialize) {
    if (checking) return;
    checking = true;
    sealError = false;
    paint();
    try {
      const draft = initialize ? await sealDemo() : await advanceSeal(seal);
      const checked = await inspectSeal(draft);
      seal = draft;
      sealAnalysis = checked;
    } catch {
      sealError = true;
    } finally {
      checking = false;
      if (isActive() && current.kind === 'seal') {
        paint();
        if (sealError || !seal || seal.step === 0) focus('notice-title');
        else focus(seal.step < 3 && !historical ? 'seal-work' : 'seal-continue');
      }
    }
  }

  function sealPage() {
    const step = seal?.step ?? 0;
    const labels = ['试着改一条', '重算本条', '重算后续封印'];
    const lines = sealError ? ['印纹还没算完。可以再试一次。'] : step === 0
      ? ['第二条有一格绿色。用刻刀把它改成红色，看看哪枚印先对不上。']
      : step === 1 ? sealEffect.slice(0, 2)
        : step === 2 ? ['第二条换了新印。第三条还压着旧印，接缝露了出来。']
          : ['牌上的印又接得上了。把末印拿出来一比，手里那枚还是旧的。'];
    const controls = [];
    if (!seal && sealError) controls.push(button('再算一次', () => computeSeals(true)));
    if (seal && step < 3 && !historical) {
      controls.push(button(labels[step], () => computeSeals(false), { id: 'seal-work', disabled: checking, sound: 'seal' }));
    }
    if (step > 0 && !historical) {
      controls.push(button('复原封印牌', () => computeSeals(true), { disabled: checking }));
    }
    if (step > 0) controls.push(button('收起刻刀 →', advance, { id: 'seal-continue', disabled: checking }));
    frame({
      title: '试着改一条', lines: checking ? ['匠人低头核对印纹。'] : lines,
      extra: sealAnalysis && showSeals(sealAnalysis, seal),
      controls,
    });
  }

  function paint() {
    const page = current;
    switch (page.kind) {
      case 'trade':
      case 'result': tradePage(page); return;
      case 'comparison': comparisonPage(); return;
      case 'ink': inkPage(false); return;
      case 'ink-result': inkPage(true); return;
      case 'seal':
        sealPage();
        if (!seal && !checking && !sealError) void computeSeals(true);
        return;
      case 'summer':
        frame({
          title: '夏天的第一阵热风', lines: summer, scene: 'summer',
          controls: [next('走进第三章 →'), button('重玩第二章', restart)],
        });
        return;
      default: {
        const lines = page.lines.slice();
        if (page.comparisonSummary) {
          const [privateSide, publicSide] = comparison.map(side => side.records.at(-1));
          lines.push(`第四季结束，私下记录的集市余额是 ${privateSide.totalWealth} 铜币。公开记录这一边是 ${publicSide.totalWealth} 铜币。`);
        }
        frame({
          ...page, lines,
          board: page.showBoard ? publicBoard(rowsFor(opening.market)) : null,
          controls: [next(page.next)],
        });
      }
    }
  }

  return {
    pages,
    get balance() { return market.agents[0].wallet; },
    render(page, past) {
      if (page !== current) comparisonGuide.index = -1;
      current = page;
      historical = past;
      paint();
      focus('notice-title');
    },
  };
}
