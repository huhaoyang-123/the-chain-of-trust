import {
  cabinet, comments, convoy, feeWords, forge, orderLost, orderOpening, orderReturned,
  otherBill, reality, sealing, tea, waiting,
} from '../content/level-four.js';
import { runCabinet, sealCabinet } from '../simulation/cabinet.js';
import { cabinetScene, orderReceipt, outcomeLedger, quarterLedger, ruleName, workbench } from '../ui/cabinet.js';
import { button, element } from '../ui/noticeboard.js';

function scene(title, lines, next, backdrop) {
  return { kind: 'scene', shortLabel: title, title, lines, next, backdrop };
}

function quarter(number, next) {
  return { kind: 'quarter', shortLabel: `第 ${number} 季的账`, number, next };
}

export function createChapterFour({ root, advance, rewind, restart, focus }) {
  const pages = [
    scene('布商', convoy.slice(0, 2), '看看围观的人 →', 'convoy'),
    scene('车轮停下以后', convoy.slice(2), '去酒棚看看 →', 'convoy'),
    scene('另一笔账', otherBill, '去铁匠铺找长老 →', 'shadow'),
    scene('铁匠铺里的长老', forge, '等天亮 →', 'forge'),
    scene('铁柜', cabinet, '坐到柜门前 →', 'cabinet'),
    { kind: 'rules', shortLabel: '柜门上的字' },
    { kind: 'sealed', shortLabel: '封条' },
    quarter(1, '看看磨洋工 →'),
    { kind: 'delay', shortLabel: '磨洋工' },
    quarter(2, '推进至第三季 →'),
    quarter(3, '看看布商的大单 →'),
    { kind: 'order', shortLabel: '布商的那一单' },
    { kind: 'order-result', shortLabel: '柜门开了' },
    quarter(4, '推进至第五季 →'),
    quarter(5, '听听长老的评语 →'),
    { kind: 'outcome', shortLabel: '长老的评语' },
    scene('现实对照', reality, '往公示牌那边走 →'),
    scene('夜里的茶杯', tea.slice(0, 2), '再看一眼 →', 'tea'),
    { kind: 'coda', shortLabel: '杯边的钱袋' },
  ].map(page => ({ ...page, chapter: 4 }));
  const ruleIndex = pages.findIndex(page => page.kind === 'rules');
  const attempts = [];
  let current;
  let draft = sealCabinet({});
  let trial = null;
  let run = null;
  const workbenchGuide = {};

  const next = (label, options) => button(label, advance, options);

  function frame({ title, lines, controls, backdrop, extra, sealed = false }) {
    const article = element('article', '', 'paper chapter-paper cabinet-paper');
    const heading = element('h2', title);
    heading.id = 'cabinet-title';
    heading.tabIndex = -1;
    const header = element('header', '', 'chapter-paper-head');
    header.append(heading);
    if (sealed) header.append(element('span', '已封柜', 'cabinet-seal-mark'));
    article.append(header);
    for (const line of lines) article.append(element('p', line, 'chapter-prose'));
    if (extra) article.append(extra);
    const actions = element('div', '', 'chapter-actions');
    actions.append(...controls);
    article.append(actions);
    if (backdrop) {
      const vista = element('div', '', 'notice-vista');
      vista.append(cabinetScene(backdrop));
      root.replaceChildren(vista, article);
    } else {
      root.replaceChildren(article);
    }
  }

  function editRule(id, enabled) {
    if (run || current.kind !== 'rules') return;
    draft = sealCabinet({ ...draft, [id]: enabled });
    rulesPage();
    focus(`cabinet-rule-${id}`);
  }

  function tryTrade(example) {
    if (run || current.kind !== 'rules') return;
    trial = example;
    rulesPage();
    focus('cabinet-preview-result');
  }

  function deploy() {
    if (run || current.kind !== 'rules') return;
    run = runCabinet(draft);
    advance();
  }

  function retry() {
    if (current.kind !== 'outcome' || !run) return;
    draft = run.rules;
    run = null;
    trial = null;
    rewind(ruleIndex);
  }

  function rulesPage() {
    const locked = Boolean(run);
    const tools = element('div');
    tools.append(element('p', '封柜前可先试刻。要过关，五季财富须每季增长，等不到另一包的货不能一直锁着，布商的绸缎也不能被石头换走。', 'feedback-note'));
    tools.append(workbench({ rules: run?.rules ?? draft, trial, locked, onRule: editRule, onTrial: tryTrade, guideState: workbenchGuide }));
    frame({
      title: '柜门上的字',
      lines: [locked ? `封条内刻着：${ruleName(run.rules)}。这只柜按原字行事。` :
        '长老把三块薄铁片搁在你面前。“先试。贴封条以前，刻错的字还来得及换。”', feeWords],
      extra: tools,
      controls: [locked ? next('回看封条 →') : button('部署并封柜', deploy, { sound: 'seal' })],
    });
  }

  function showQuarter() {
    const { number, next: label } = current;
    const row = run.quarters[number - 1];
    const tally = number === 1
      ? '第一季收摊，长老拨了一下算盘，给柜子记下第一笔力钱。'
      : '长老把算盘上的账抄进簿子，把柜里没取走的货也逐件数过。';
    frame({
      title: current.shortLabel, lines: [
        tally, `本季 ${row.trades} 笔普通买卖交割，添了 ${row.goodsGain} 铜币，开门的力钱收了 ${row.fees} 铜币。`,
      ],
      extra: quarterLedger(run, number), controls: [next(label)],
    });
  }

  function showOrder(revealed) {
    const { order, rules } = run;
    let lines = orderOpening;
    let title = '布商的那一单';
    let backdrop = rules.escrow ? 'cabinet' : 'convoy';
    if (!rules.escrow) lines = [
      '布商把十几卷绸缎搬到石台旁。封好的铁柜在几步远的地方。',
      orderOpening[1],
      '两只包裹隔着一道石缝。布商抬手去解绳。',
    ];
    if (revealed) {
      const returned = order.status === 'rejected';
      title = returned ? '绸缎回到车上' : '空了的车';
      backdrop = returned ? 'returned-silk' : 'empty-cart';
      lines = returned ? [orderReturned] : [
        orderLost, '后来押金匣赔回来三枚铜币。布商掂了掂，把钱收进袖里，车上还是空的。',
      ];
      if (rules.forfeiture) lines.push('柜脚又响了一声。另一头押下的三枚铜币，落进了布商那一格。');
    }
    const extra = element('div');
    const challenge = element('p', revealed
      ? run.guardedOrder ? '挑战二已守住 · 石头未能交割，绸缎原卷退回。' : '挑战二失守 · 石头换走了布商的绸缎。'
      : '挑战二 · 遇到石头时，要阻止交割，让布商保住绸缎。', 'feedback-note');
    if (revealed) challenge.dataset.result = run.guardedOrder ? 'pass' : 'fail';
    extra.append(challenge);
    if (revealed) extra.append(orderReceipt(order));
    frame({
      title, lines, backdrop, sealed: true,
      extra,
      controls: [next(revealed ? '记下第四季的账 →' : rules.escrow ? '听柜门的动静 →' : '揭开包裹 →')],
    });
  }

  function showOutcome() {
    if (!attempts.includes(run)) attempts.push(run);
    const lines = [comments[run.verdict]];
    if (!run.guardedDelay) lines.push('还有人的货锁在里面。他们走到柜门前，总要再拽一下门环。');
    if (!run.guardedOrder) lines.push('下一回再有整车绸缎来，石台上的空子还在。');
    const passed = run.verdict === 'passed';
    const status = element('div', '', 'feedback-note');
    status.dataset.result = passed ? 'pass' : 'fail';
    status.append(element('strong', passed ? '已通关 · 守住两次挑战，五季财富均增长。' : '未通关'));
    if (!run.guardedDelay || !run.guardedOrder) {
      const missing = [];
      if (!run.guardedDelay) missing.push(`${run.quarters.at(-1).pending} 件货仍锁在柜里`);
      if (!run.guardedOrder) missing.push('布商的绸缎被石头换走');
      status.append(element('p', `本次规则过松 · ${missing.join('，')}。`));
    }
    const slow = run.quarters.find(season => season.net <= 0);
    if (slow) status.append(element('p', `本次力钱过高 · 第 ${slow.quarter} 季收了 ${slow.fees} 枚，财富${slow.net ? `减少 ${-slow.net} 枚` : '持平'}。`));
    const extra = outcomeLedger(run, attempts);
    extra.prepend(status);
    const controls = passed ? [next('读现实对照 →')] : [button('另铸一只铁柜', retry)];
    frame({ title: '长老的评语', lines, extra, controls });
  }

  function paint() {
    switch (current.kind) {
      case 'rules': rulesPage(); break;
      case 'sealed':
        frame({
          title: '封条', lines: run.rules.escrow ? sealing : [
            '匠人把封条贴到空柜门上。这一回，货还是照旧摆上石台。', ...sealing.slice(1),
          ],
          backdrop: 'cabinet', sealed: true, controls: [next('看看第一季的账 →')],
        });
        break;
      case 'quarter': showQuarter(); break;
      case 'delay': {
        const detail = run.delay.status === 'returned' ? `日落后 ${run.quarters[1].returned} 件货都退回了。`
          : run.guardedDelay ? '另一包没来，先到的人把货带回，柜里没有冻结货。'
            : `${run.quarters[1].pending} 件货一直锁在柜里。`;
        const challenge = element('p', `挑战一 · 等不到另一包的货不能一直锁着。${run.guardedDelay ? '已守住' : '未守住'}，${detail}`, 'feedback-note');
        challenge.dataset.result = run.guardedDelay ? 'pass' : 'fail';
        frame({
          title: '磨洋工', lines: waiting[run.delay.status], backdrop: 'shirker',
          extra: challenge, controls: [next('记下第二季的账 →')],
        });
        break;
      }
      case 'order': showOrder(false); break;
      case 'order-result': showOrder(true); break;
      case 'outcome': showOutcome(); break;
      case 'coda':
        frame({
          title: '杯边的钱袋', lines: tea.slice(2), backdrop: 'tea', controls: [next('走进第五章 →'), button('重玩第四章', restart)],
        });
        break;
      default: frame({ ...current, controls: [next(current.next)] });
    }
  }

  return {
    pages,
    render(page) {
      if (page !== current) workbenchGuide.index = -1;
      current = page;
      paint();
      focus('cabinet-title');
    },
  };
}
