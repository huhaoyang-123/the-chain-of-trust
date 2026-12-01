import {
  autumn, coffer, depositNotes, emptyStall, firstWords, identities, newcomerReply, newcomers, reality, river,
  settlements, summer, watchman,
} from '../content/level-three.js';
import { shuffled } from '../simulation/random.js';
import { SHIP, STONE } from '../simulation/trade.js';
import {
  depositPosition, depositSweep, identitySeasons, runIdentityMarket, settleNewcomer,
} from '../simulation/identity-market.js';
import { button, element } from '../ui/noticeboard.js';
import { coldLedger, depositLab, identityScene, nameCard, totals } from '../ui/identities.js';
import { chartGuide } from '../ui/chart-guide.js';

function scene(title, lines, next, backdrop, character) {
  return { kind: 'scene', shortLabel: title, title, lines, next, backdrop, character };
}

function makePages(lineup) {
  return [
    scene('第三章：换马甲', summer, '去河边打水 →', 'summer'),
    scene('黄昏的河边', river.slice(0, 3), '看那块新木牌 →', 'river'),
    scene('新名字', river.slice(3), '回到集市 →', 'river-glance'),
    scene('生面孔', identities, '看看谁在石台前 →', 'summer'),
    ...lineup.flatMap((person, round) => [
      { kind: 'trade', shortLabel: `第 ${round + 1} 笔 · 空白的新人`, caption: person.name, person, round },
      { kind: 'reveal', shortLabel: `第 ${round + 1} 笔 · 结果`, caption: '这一笔的结果', person, round },
    ]),
    { kind: 'cold', shortLabel: '谁肯和新人交易' },
    { kind: 'stall', shortLabel: '小满的摊位' },
    { kind: 'stall-end', shortLabel: '第四天' },
    scene('入口的木匣', coffer, '试着定一笔押金 →', 'gate', 'elder'),
    { kind: 'deposit', shortLabel: '开户押金' },
    scene('守夜人陈伯', [...watchman, '陈伯把灯提高一点。“这盏灯，照不了整条街。”'], '试试漏查时的押金 →', 'watch-post'),
    { kind: 'advanced', shortLabel: '灯照不到的地方' },
    { kind: 'settlement', shortLabel: '长老合上算盘' },
    scene('现实对照', [
      reality,
      '木匣把身份与押金绑在一起。PoW 依赖计算资源，PoS 依赖质押和协议规定的罚没，具体代价由各自的规则决定。',
    ], '听镇口的车轮声 →'),
    scene('暑气渐退', autumn.slice(0, 2), '望向镇口 →', 'autumn'),
    { kind: 'autumn', shortLabel: '镇口的车轮声' },
  ].map(page => ({ ...page, chapter: 3 }));
}

const signed = value => value > 0 ? `+${value}` : String(value).replace('-', '−');

function depositNarration(run, amount, capture) {
  const { admitted, attempts, captured } = totals(run);
  if (capture < 100) {
    if (!attempts) return admitted
      ? '灯晃了几下。换名的人在门外算过一遍，没有进来。还有新人拿得起押金。'
      : '换名的人走了。还想开张的新人也把钱袋系好，留在门外。';
    if (run.expectedProfit === 0) return '还有人进来赌刚好够本。那盏灯，只照见其中几笔。';
    return `灯绕了几条街。换名的人进来了 ${attempts} 次，陈伯查到了 ${captured} 次。`;
  }
  if (amount <= 1) return depositNotes[0];
  if (amount === 2) return depositNotes[1];
  if (amount === 3) return '铜锁上了。有人站在木匣旁盘算，哪怕被抓，骗一回也刚好够本。';
  if (amount === 4) return depositNotes[2];
  return amount <= 7 ? depositNotes[3] : depositNotes[4];
}

export function createChapterThree({ root, random, advance, restart, focus, balanceFromChapterTwo }) {
  const pages = makePages(shuffled(newcomers, random));
  const trades = [];
  const cachedRuns = new Map();
  let wallet;
  let current;
  let historical = false;
  let cold = null;
  const coldGuide = {};
  let through = 0;
  let basic = { deposit: 0, capture: 100 };
  let advanced = { deposit: 0, capture: 50 };
  let advancedVisited = false;

  function getResults(chance) {
    if (!cachedRuns.has(chance)) cachedRuns.set(chance, depositSweep(chance));
    return cachedRuns.get(chance);
  }

  const next = label => button(label, advance);

  function frame({ title, lines, backdrop, character, trade, board, extra, controls, balance }) {
    const parts = [];
    if (backdrop) {
      const view = element('div', '', board ? 'notice-vista with-board' : 'notice-vista');
      view.append(identityScene(backdrop, character, trade));
      if (board) view.append(board);
      parts.push(view);
    }
    const article = element('article', '', 'paper chapter-paper identity-paper');
    const header = element('header', '', 'chapter-paper-head');
    const heading = element('h2', title);
    heading.tabIndex = -1;
    heading.id = 'identities-title';
    header.append(heading);
    if (balance !== undefined) header.append(element('p', `${balance} 铜币`, 'notice-wallet'));
    article.append(header);
    for (const line of lines) if (line) article.append(element('p', line, 'chapter-prose'));
    if (extra) article.append(extra);
    if (controls.length) {
      const actions = element('div', '', 'chapter-actions identity-actions');
      actions.append(...controls);
      article.append(actions);
    }
    parts.push(article);
    root.replaceChildren(...parts);
  }

  function choose(page, move) {
    if (current !== page || trades[page.round]) return;
    const outcome = settleNewcomer(move, page.person.move, wallet);
    trades[page.round] = { ...outcome, before: wallet, reply: newcomerReply(page.person, move) };
    wallet = outcome.cash;
    advance();
  }

  function tradePage(page) {
    const { person, round } = page;
    const stored = trades[round];
    const revealed = page.kind === 'reveal';
    const view = {
      title: `第 ${round + 1} 笔 · ${person.name}`,
      backdrop: 'trade', character: person, board: nameCard(person, revealed ? stored : null),
      balance: revealed ? stored.cash : stored?.before ?? wallet,
    };
    if (!revealed) {
      frame({
        ...view,
        lines: [person.opening, firstWords[person.id]],
        controls: stored ? [next('查看这笔结果 →')] : [
          button('发货', () => choose(page, SHIP), { sound: 'goods' }), button('发石头', () => choose(page, STONE), { sound: 'stone' }),
          button('拒绝交易', () => choose(page, 'decline')),
        ],
      });
      return;
    }
    const status = stored.declined
      ? '你拒绝了交易。包裹没有打开，钱包和封印牌都没有变化。'
      : `这笔交易，你 ${signed(stored.playerDelta)} 铜币，对方 ${signed(stored.otherDelta)} 铜币。`;
    const summary = element('p', status, 'trade-result');
    summary.setAttribute('role', 'status');
    frame({
      ...view, trade: stored, lines: [stored.reply], extra: summary,
      controls: [next(round === 3 ? '试试怎样对待新人 →' : '下一位 →')],
    });
  }

  function coldPage() {
    const description = '长老把算盘拨回起点。“只凭那一片空白，你肯和新人做生意吗？”';
    if (!cold) {
      frame({
        title: '谁肯和新人交易', lines: [description], controls: [
          button('给所有新人机会', () => startCold(true)),
          button('一律拒绝新人', () => startCold(false)),
        ],
      });
      return;
    }

    function runTo(nextSeason) {
      through = nextSeason;
      paint();
      focus(through === identitySeasons ? 'cold-follow' : 'cold-step');
    }

    const finished = through === identitySeasons;
    const controls = finished ? [button('去看看小满 →', advance, { id: 'cold-follow' })] : [
      button('推进一季', () => runTo(through + 1), { id: 'cold-step' }),
      button('看到第四季', () => runTo(identitySeasons)),
    ];
    if (!historical) controls.push(button('重选怎么对待新人', () => {
      cold = null;
      coldGuide.index = -1;
      through = 0;
      paint();
      focus('identities-title');
    }));
    const ledger = coldLedger(cold.run, through);
    const latest = cold.run.seasons[through - 1];
    const figures = element('div');
    figures.id = 'identity-cold-guide';
    figures.append(ledger);
    if (latest) {
      const card = ledger.lastElementChild;
      card.classList.add('metric-change');
      chartGuide(figures, [
        { target: () => card, anchor: () => ledger, text: () => `只看第 ${latest.quarter} 季。诚实新人进场 ${latest.admitted} 人、被拒 ${latest.blocked} 人，换名行骗 ${latest.attempts} 笔。` },
        { target: () => card, anchor: () => ledger, text: () => cold.trust
          ? '空白木牌让诚实新人有机会开张，也让换了名字的人获得出手的机会。你可以重选「一律拒绝新人」，再对照同一季。'
          : '换名的人进不来，木牌同样空白的诚实新人也进不来。你可以重选「给所有新人机会」，再对照同一季。' },
      ], coldGuide);
    }
    frame({
      title: '谁肯和新人交易',
      lines: [cold.trust
        ? '你请大家给空白名字一次机会。第一次进集市的人和换了名字的人，都可以把包裹放上石台。'
        : '你请大家先守住眼前的买卖。凡是名字下没记录的，石台前都不揭包。'],
      controls, extra: figures,
    });
  }

  function startCold(trust) {
    cold = { trust, run: runIdentityMarket({ trust }) };
    through = 0;
    paint();
    focus('cold-step');
  }

  function stallPage(last) {
    const figures = totals(cold.run);
    const lines = cold.trust ? (last ? [
      `四季里，${figures.admitted} 位诚实新人做成了生意。与此同时，换了名字的人又骗了 ${figures.attempts} 笔。`,
      '小满把石台上的布掸平。“有人肯停下来，我才有地方摆摊。”',
    ] : [
      '小满的包裹终于有人肯打开。石台另一边，有人刚领走一块新名字的木牌。',
      '他把鞋放上石台时，还有些手抖。“下回我还来。”',
    ]) : (last ? emptyStall.slice(3) : emptyStall.slice(0, 3));
    frame({
      title: last ? (cold.trust ? '留下的人' : '第四天') : '小满的摊位', lines, backdrop: 'departure',
      character: last && !cold.trust ? undefined : 'xiaoman',
      controls: [next(last ? '去集市口找长老 →' : '再过几天 →')],
    });
  }

  function labPage(isAdvanced) {
    if (isAdvanced && !advancedVisited) {
      advanced = { ...advanced, deposit: basic.deposit };
      advancedVisited = true;
    }
    const selected = isAdvanced ? advanced : basic;
    frame({
      title: isAdvanced ? '灯照不到的地方' : '开户押金',
      lines: [isAdvanced
        ? '陈伯只能查到一部分人。骗一笔能拿到三枚，预期罚没至少三枚才打平，再多一点，换名才会赔本。'
        : '押金要先从钱袋锁进木匣。守规交易两笔后原数取回，查到行骗就赔给受害者。拖动滑块，看四季后的集市。'],
      controls: [],
      extra: depositLab({
        initial: selected, advanced: isAdvanced, locked: historical, getResults, width: root.clientWidth - 58,
        note: depositNarration, finish: advance,
        onChange: setting => { if (isAdvanced) advanced = setting; else basic = setting; },
      }),
    });
  }

  function marketEnding() {
    const results = getResults(advanced.capture);
    const final = results[advanced.deposit];
    const status = depositPosition(advanced.deposit, results);
    const counts = totals(final);
    const copy = {
      best: counts.attempts ? '长老摸着算盘，没有马上合上。“这一档做成的买卖最多，可还有人敢换名字进来。”陈伯手里的灯往远处一晃，那边仍旧黑着。' : settlements[0],
      low: settlements[1],
      high: counts.attempts
        ? '木匣前的人少了。还拿得起押金的换名者却照样进来，等陈伯的灯转向另一条街。'
        : counts.admitted ? settlements[2].replace('再没有生人来', '来的生面孔少了许多')
          .replace('进来的就只剩下一种人了', '能进来的钱袋都得够沉') : settlements[2],
    };
    const peak = Math.max(...results.map(run => run.totalWealth));
    const slots = results.flatMap((run, amount) => run.totalWealth === peak ? [amount] : []);
    frame({
      title: '长老合上算盘', backdrop: 'gate', character: 'elder',
      lines: [
        copy[status],
        `押金 ${advanced.deposit} 枚，查获率 ${advanced.capture}%。四季后总财富 ${final.totalWealth} 枚，有 ${counts.admitted} 位诚实新人进场。这次试验的最高点在押金 ${slots.join('、')} 枚。`,
      ],
      controls: [next('读现实对照 →')],
    });
  }

  function paint() {
    switch (current.kind) {
      case 'trade':
      case 'reveal': tradePage(current); break;
      case 'cold': coldPage(); break;
      case 'stall':
      case 'stall-end': stallPage(current.kind === 'stall-end'); break;
      case 'deposit':
      case 'advanced': labPage(current.kind === 'advanced'); break;
      case 'settlement': marketEnding(); break;
      case 'autumn':
        frame({
          title: '镇口的车轮声', lines: autumn.slice(2), backdrop: 'autumn',
          controls: [next('走进第四章 →'), button('重玩第三章', restart)],
        });
        break;
      default: frame({ ...current, controls: [next(current.next)] });
    }
  }

  return {
    pages,
    render(page, past) {
      if (wallet === undefined) wallet = balanceFromChapterTwo();
      if (page !== current) coldGuide.index = -1;
      current = page;
      historical = past;
      paint();
      focus('identities-title');
    },
  };
}
