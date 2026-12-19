import '../ui/market.css';
import '../ui/noticeboard.css';
import '../ui/identities.css';
import '../ui/cabinet.css';
import '../ui/finale.css';
import '../ui/cover.css';
import '../ui/landscape.css';
import { phoneLandscape } from '../ui/landscape.js';
import { createChapterTwo } from './chapter-two.js';
import { createChapterThree } from './chapter-three.js';
import { createChapterFour } from './chapter-four.js';
import { createChapterFive } from './chapter-five.js';
import { createSandbox } from './sandbox.js';
import {
  coda, dispersal, dispersalNote, elderClosing, elderOpening, prologue, reality,
  seasonNotes, SEASONS, selectEncounters, tradeRules, tradeStory, walletNote,
} from '../content/level-one.js';
import { PLAYER_ID, levelOneMarket } from '../content/prototype.js';
import { advanceQuarter, createMarket, settleTrade } from '../simulation/market.js';
import { createRandom } from '../simulation/random.js';
import { SHIP, STONE } from '../simulation/trade.js';
import { markTradeChoice, formatWalletDelta, merchantArrival, merchantResponse, uncoverParcels } from '../ui/motion.js';
import { installMusic } from '../ui/music.js';
import { installSound } from '../ui/sound.js';
import { chartGuide } from '../ui/chart-guide.js';
import { image } from '../ui/noticeboard.js';
import { initialMetrics, marketReflection, predictionFeedback, renderObservatory, renderPredictionOptions } from '../ui/observatory.js';

const $ = id => document.getElementById(id);
const asset = name => `${import.meta.env.BASE_URL}assets/level-one/${name}.webp`;
const stage = $('stage');
const merchant = $('merchant');
const covers = [...stage.querySelectorAll('.covering')];
const reveals = [...stage.querySelectorAll('.reveal')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const text = (id, value) => { $(id).textContent = value; };
const visible = (id, yes) => { $(id).hidden = !yes; };
const amount = n => n > 0 ? `+${n}` : String(n).replace('-', '−');
const nameOfMove = move => move === SHIP ? '发货' : '发石头';
const reflections = [
  null, null, ['chapter-two', 'two', 'night'], ['chapter-three', 'three', 'gate'],
  ['chapter-four', 'four', 'tea'], ['chapter-five', 'five', 'snow'],
];
const chapterMenu = [
  { title: '第一章：陌生人的集市', menu: 'chapter-navigation', list: 'page-links', position: 'page-position' },
  { title: '第二章：公示牌', menu: 'chapter-two-navigation', list: 'chapter-two-links', position: 'chapter-two-position' },
  { title: '第三章：换马甲', menu: 'chapter-three-navigation', list: 'chapter-three-links', position: 'chapter-three-position' },
  { title: '第四章：自动铁柜', menu: 'chapter-four-navigation', list: 'chapter-four-links', position: 'chapter-four-position' },
  { title: '第五章：谁来记账', menu: 'chapter-five-navigation', list: 'chapter-five-links', position: 'chapter-five-position' },
  { title: '终章：沙盒', menu: 'chapter-finale-navigation', list: 'chapter-finale-links', position: 'chapter-finale-position' },
];

let pages;
let pageIndex;
let furthest;
let story;
let narrativeRandom;
let market;
let records;
let prediction;
let transactions;
let navButtons;
let browsingChapter = 0;
let openedDirectory = false;
let chapterTwo;
let chapterTwoStart;
let chapterThree;
let chapterThreeStart;
let chapterFour;
let chapterFourStart;
let chapterFive;
let chapterFiveStart;
let sandbox;
let sandboxStart;
let pendingReveal = null;
let animations = [];

function storyPage(title, lines, next, scene = 'prologue', shortLabel = title) {
  return { kind: 'story', title, lines, next, scene, shortLabel };
}

function makePages(encounters) {
  return [
    { kind: 'cover', shortLabel: '封面' },
    storyPage('第一章：陌生人的集市', prologue.slice(0, 2), '走进晨雾 →', 'prologue', '晨雾'),
    storyPage('木箱里的铜币', prologue.slice(2), '看看石台 →', 'arrival'),
    storyPage('石台上的旧规矩', tradeRules.slice(0, 2), '读石沿上的账 →', 'rules'),
    {
      ...storyPage('石沿上的账', tradeRules.slice(2, 3), '走到石台 →', 'payoffs'),
      payoffLines: tradeRules.slice(3, 7), afterRules: tradeRules.slice(7),
    },
    ...encounters.flatMap((encounter, round) => [
      { kind: 'trade', shortLabel: `第 ${round + 1} 笔 · 出场`, caption: encounter.name, encounter, round },
      { kind: 'result', shortLabel: `第 ${round + 1} 笔 · 揭晓`, caption: '包裹揭晓', encounter, round },
      { kind: 'wallet', shortLabel: `第 ${round + 1} 笔 · 钱包的声音`, caption: '钱包的声音', encounter, round },
    ]),
    { kind: 'dispersal', shortLabel: '散集' },
    { ...storyPage('长老的账', elderOpening, '看看谁在做生意 →', 'elder'), showElder: true },
    { kind: 'prediction', shortLabel: '认识商人与竞猜' },
    { kind: 'market', shortLabel: '看演化' },
    { ...storyPage('长老搁下算盘', [elderClosing], '现实对照 →', 'late-elder'), showElder: true, marketSummary: true },
    { kind: 'lesson', shortLabel: '现实对照' },
    storyPage('空白的木牌', coda.slice(0, 1), '走近看看 →', 'coda'),
    storyPage('木牌前', coda.slice(1), '走进第二章 →', 'board'),
  ];
}

function stopMotion() {
  for (const animation of animations) animation.cancel();
  animations = [];
}

function focus(id) {
  const element = $(id);
  element.focus({ preventScroll: true });
  const { top, bottom } = element.getBoundingClientRect();
  const viewport = $('main').getBoundingClientRect();
  if (top < viewport.top || bottom > Math.min(viewport.bottom, innerHeight)) {
    element.scrollIntoView({ block: 'nearest' });
  }
}

function makeNavigation() {
  navButtons = pages.map((page, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      if (index > furthest) return;
      goTo(index);
    });
    item.append(button);
    return button;
  });
  const items = navButtons.map(button => button.parentElement);
  const starts = [...chapterStarts(), pages.length];
  chapterMenu.forEach(({ list }, index) => {
    const section = items.slice(starts[index], starts[index + 1]);
    $(list).replaceChildren(...section);
    $(list).style.setProperty('--chapter-pages', section.length);
  });
}

function chapterStarts() {
  return [0, chapterTwoStart, chapterThreeStart, chapterFourStart, chapterFiveStart, sandboxStart];
}

function renderNavigation() {
  visible('page-nav', furthest > 0);
  const page = pages[pageIndex];
  const starts = chapterStarts();
  chapterMenu.forEach(({ menu, position }, index) => {
    visible(menu, index === browsingChapter);
    $(menu).open = index === browsingChapter && openedDirectory;
    text(position, (page.chapter ?? 1) === index + 1 ? page.caption ?? page.shortLabel : '');
  });
  $('chapter-prev').disabled = browsingChapter === 0;
  $('chapter-next').disabled = browsingChapter === starts.length - 1 || starts[browsingChapter + 1] > furthest;
  navButtons.forEach((button, index) => {
    const reached = index <= furthest;
    const current = index === pageIndex;
    button.disabled = !reached;
    button.title = reached ? pages[index].shortLabel : '尚未到达';
    const chapterIndex = index - starts[(pages[index].chapter ?? 1) - 1];
    button.setAttribute('aria-label', `第 ${chapterIndex + 1} 页，${button.title}`);
    if (current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}

function showStage(scene, { encounter, elder = false, event } = {}) {
  stage.dataset.scene = scene;
  const sceneAsset = scene === 'coda' || scene === 'board' ? 'dusk' : 'dawn';
  $('scene-bg').src = asset(sceneAsset);
  visible('cast', Boolean(encounter) || elder || scene === 'arrival');
  visible('player', !elder);
  visible('merchant', Boolean(encounter) || elder);
  if (encounter || elder) {
    const name = elder ? 'elder' : encounter.id;
    merchant.src = asset(name);
    merchant.dataset.merchant = name;
  }
  for (const parcel of stage.querySelectorAll('.parcel')) parcel.hidden = !encounter;
  for (const cover of covers) cover.hidden = Boolean(event);
  for (const item of reveals) item.hidden = !event;
  if (event) {
    const [player, other] = event.traders;
    reveals[0].src = asset(player.move === SHIP ? 'goods' : 'stone');
    reveals[1].src = asset(other.move === SHIP ? encounter.cargoImage : 'stone');
  }
  visible('cover-title', scene === 'cover');
  visible('story-strip', scene !== 'cover');
}

function showLines(id, lines, tag) {
  $(id).replaceChildren(...lines.map(line => {
    const element = document.createElement(tag);
    element.textContent = line.replace(/^\*|\*$/g, '');
    return element;
  }));
}

function tell(title, lines, { payoffLines = [], afterRules = [] } = {}) {
  text('scene-title', title);
  text('story', lines[0]);
  showLines('story-more', lines.slice(1), 'p');
  showLines('rule-board', payoffLines, 'li');
  showLines('story-after-rules', afterRules, 'p');
  visible('rule-board', payoffLines.length > 0);
}

function actions({ choose = false, skip = false, next = '' } = {}) {
  visible('choices', choose);
  visible('action-prompt', choose);
  visible('skip', skip);
  visible('next', Boolean(next));
  text('next', next);
}

function wallet(balance, delta) {
  visible('wallet-delta', delta !== undefined);
  if (delta !== undefined) text('wallet-delta', formatWalletDelta(delta));
  visible('wallet', balance !== undefined);
  if (balance !== undefined) text('player-wallet', balance);
}

function renderTrade(page, withMotion) {
  const { encounter, round, kind } = page;
  const transaction = transactions[round];
  if (kind === 'wallet') {
    showStage('wallet');
    tell('钱包的声音', [transaction.note]);
    wallet(transaction.event.traders[0].wallet);
    actions({ next: round < 4 ? '下一位 →' : '散集 →' });
    return;
  }
  const showResult = kind === 'result';
  const event = showResult ? transaction.event : undefined;
  showStage('trade', { encounter, event });
  const title = `第 ${round + 1} 笔 · ${encounter.name}`;
  if (!showResult) {
    tell(title, [encounter.story]);
    wallet(transaction?.before ?? story.agents[0].wallet);
    actions(transaction ? { next: '查看揭晓 →' } : { choose: true });
    if (withMotion && !reduce.matches && typeof merchant.animate === 'function') {
      animations = [merchantArrival(merchant, encounter.id)];
    }
    return;
  }
  const [player, other] = event.traders;
  tell(title, [tradeStory(encounter, player.move)]);
  wallet(player.wallet, player.delta);
  const otherCargo = other.move === SHIP ? encounter.cargo : '石头';
  text('trade-result',
    `你${nameOfMove(player.move)}，${amount(player.delta)} 铜币。对方包里是${otherCargo}，${amount(other.delta)} 铜币。两人净收益合计 ${amount(player.delta + other.delta)}。`);
  visible('trade-result', true);
  actions({ next: '听听钱包的声音 →' });
  if (withMotion && !reduce.matches && typeof merchant.animate === 'function') {
    animations = [merchantResponse(merchant, encounter.id, player.move === SHIP)];
  }
}

function resetMarket() {
  marketGuide.close();
  market = createMarket(levelOneMarket);
  records = [initialMetrics(market)];
  $('season-notes').open = false;
  $('season-ledger').open = false;
}

function renderMarket(animateChanges = false) {
  const historical = pageIndex < furthest;
  const latest = records.at(-1);
  const feedback = predictionFeedback(latest, prediction);
  renderObservatory(records, animateChanges);
  marketGuide.update();
  $('prediction-feedback').toggleAttribute('data-resolved', latest.quarter === SEASONS);
  $('reset-market').disabled ||= historical;
  text('prediction-heading', feedback.heading);
  text('prediction-result', feedback.copy);
  $('season-vignette').dataset.quarter = latest.quarter;
  text('season-heading', latest.quarter ? `第 ${latest.quarter} 季` : '开市');
  text('season-copy', latest.quarter === 0
    ? '算盘刚拨过第一档，石台前的人还等着开市。'
    : seasonNotes[latest.quarter - 1] ?? '算盘停了，石台前也静了。');
  const witnessed = seasonNotes.slice(0, latest.quarter);
  showLines('season-notes-list', witnessed.map((line, index) => `第 ${index + 1} 季 · ${line}`), 'li');
  visible('season-notes', witnessed.length > 0);
}

function renderPage(withMotion) {
  const page = pages[pageIndex];
  const chapter = page.chapter ?? 1;
  visible('theatre', chapter === 1 && !['prediction', 'market', 'lesson'].includes(page.kind));
  visible('market-prediction', page.kind === 'prediction');
  visible('observatory', page.kind === 'market');
  visible('lesson', page.kind === 'lesson');
  visible('chapter-two', chapter === 2);
  visible('chapter-three', chapter === 3);
  visible('chapter-four', chapter === 4);
  visible('chapter-five', chapter === 5);
  visible('chapter-finale', chapter === 6);
  visible('masthead', page.kind !== 'cover');
  text('chapter-heading', chapterMenu[chapter - 1].title);
  renderNavigation();
  $('main').scrollTop = 0;
  window.scrollTo(0, 0);
  if (chapter !== 1) {
    const controller = [chapterTwo, chapterThree, chapterFour, chapterFive, sandbox][chapter - 2];
    controller.render(page, pageIndex < furthest);
    if (page.shortLabel === '现实对照') {
      const banner = document.createElement('div');
      banner.className = 'reflection-banner';
      const [root, artChapter, art] = reflections[chapter];
      banner.append(image(art, '', artChapter));
      $(root).querySelector('article').prepend(banner);
      $('main').scrollTop = 0;
    }
    return;
  }
  if (page.kind === 'prediction') {
    renderPredictionOptions(records[0].counts, prediction);
    visible('prediction-return', Boolean(prediction));
    $('prediction-form').querySelector('[type="submit"]').hidden = Boolean(prediction);
    focus('prediction-title');
    return;
  }
  if (page.kind === 'market') {
    renderMarket();
    focus('market-title');
    return;
  }
  if (page.kind === 'lesson') {
    text('reality-copy', reality);
    focus('lesson-title');
    return;
  }
  if (page.kind === 'cover') {
    landscape.leave();
    showStage('cover');
    focus('start');
    return;
  }

  visible('trade-result', false);
  if (['trade', 'result', 'wallet'].includes(page.kind)) {
    renderTrade(page, withMotion);
  } else if (page.kind === 'dispersal') {
    showStage('dispersal');
    const balance = story.agents[0].wallet;
    tell('散集', [dispersal, dispersalNote(transactions, balance, 10)]);
    wallet(balance);
    actions({ next: '听长老算账 →' });
  } else {
    showStage(page.scene, { elder: page.showElder });
    const lines = page.marketSummary ? [...page.lines, marketReflection(records)] : page.lines;
    tell(page.title, lines, page);
    wallet();
    actions({ next: page.next });
    if (withMotion && !reduce.matches && typeof $('narration').animate === 'function') {
      animations = [$('narration').animate([
        { opacity: 0, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 310, easing: 'ease-out' })];
    }
  }
  focus('scene-title');
}

function goTo(index, withMotion = false) {
  if (!pages[index]) return;
  pendingReveal = null;
  stopMotion();
  marketGuide.close();
  const chapter = pages[index].chapter ?? 1;
  updateMusic(index !== 0, index >= sandboxStart, chapter, index === chapterStarts()[chapter - 1]);
  pageIndex = index;
  browsingChapter = (pages[index].chapter ?? 1) - 1;
  openedDirectory = false;
  markTradeChoice($('choices'));
  furthest = Math.max(furthest, index);
  renderPage(withMotion);
}

function advance(withMotion = true) {
  goTo(pageIndex + 1, withMotion);
}

async function choose(move) {
  const { kind, encounter, round } = pages[pageIndex];
  if (kind !== 'trade' || transactions[round]) return;
  const before = story.agents[0].wallet;
  const { market: next, event } = settleTrade(story, PLAYER_ID, encounter.id, move);
  story = next;
  const chosen = { event, encounter, before, note: walletNote(event, narrativeRandom) };
  transactions[round] = chosen;
  stopMotion();
  if (reduce.matches || typeof merchant.animate !== 'function') {
    advance();
    return;
  }
  pendingReveal = chosen;
  actions({ choose: true, skip: true });
  visible('action-prompt', false);
  markTradeChoice($('choices'), $(move === SHIP ? 'ship' : 'stone'));
  focus('skip');
  animations = uncoverParcels(covers);
  await Promise.allSettled(animations.map(animation => animation.finished));
  if (pendingReveal === chosen) advance();
}

function runTo(target = market.quarter + 1) {
  if (pages[pageIndex].kind !== 'market' || pageIndex < furthest) return;
  const animate = target === market.quarter + 1;
  while (market.quarter < Math.min(target, SEASONS)) {
    const { market: next, metrics, events } = advanceQuarter(market);
    const before = new Map(market.agents.map(person => [person.id, person.strategy]));
    const changes = events.filter(event => event.type === 'strategyChanged')
      .map(event => ({ ...event, from: before.get(event.merchantId) }));
    market = next;
    records.push({ ...metrics, population: next.agents, changes });
  }
  renderMarket(animate);
  if (market.quarter === SEASONS) focus('prediction-feedback');
}

function randomForStory() {
  return createRandom(crypto.getRandomValues(new Uint32Array(1))[0]);
}

function prepareChapterTwo() {
  const instance = createChapterTwo({
    root: $('chapter-two'), random: randomForStory(), advance: () => advance(),
    restart: restartChapterTwo, focus,
    isActive: () => chapterTwo === instance && pages[pageIndex]?.chapter === 2,
  });
  chapterTwo = instance;
  pages = [...pages.slice(0, chapterTwoStart), ...instance.pages];
  chapterThreeStart = pages.length;
  prepareChapterThree();
}

function prepareChapterThree() {
  chapterThree = createChapterThree({
    root: $('chapter-three'), random: randomForStory(), advance: () => advance(),
    restart: restartChapterThree, focus, balanceFromChapterTwo: () => chapterTwo.balance,
  });
  pages = [...pages.slice(0, chapterThreeStart), ...chapterThree.pages];
  chapterFourStart = pages.length;
  prepareChapterFour();
}

function prepareChapterFour() {
  chapterFour = createChapterFour({
    root: $('chapter-four'), advance: () => advance(), rewind: rewindChapterFour,
    restart: restartChapterFour, focus,
  });
  pages = [...pages.slice(0, chapterFourStart), ...chapterFour.pages];
  chapterFiveStart = pages.length;
  prepareChapterFive();
}

function prepareChapterFive() {
  chapterFive = createChapterFive({
    root: $('chapter-five'), advance: () => advance(), focus,
    rewind(index) {
      prepareSandbox();
      makeNavigation();
      rewindStory(chapterFiveStart + index);
    },
  });
  pages = [...pages.slice(0, chapterFiveStart), ...chapterFive.pages];
  sandboxStart = pages.length;
  prepareSandbox();
}

function prepareSandbox() {
  sandbox = createSandbox({
    root: $('chapter-finale'), advance: () => advance(), focus, restartGame: reset,
    rewind: index => rewindStory(sandboxStart + index),
  });
  pages = [...pages.slice(0, sandboxStart), ...sandbox.pages];
}

function rewindStory(index) {
  furthest = index;
  goTo(index);
}

function rewindChapterFour(index) {
  prepareChapterFive();
  makeNavigation();
  rewindStory(chapterFourStart + index);
}

function restartChapterFive() {
  prepareChapterFive();
  makeNavigation();
  rewindStory(chapterFiveStart);
}

function restartSandbox() {
  prepareSandbox();
  makeNavigation();
  rewindStory(sandboxStart);
}

function restartChapterFour() {
  prepareChapterFour();
  makeNavigation();
  rewindStory(chapterFourStart);
}

function restartChapterThree() {
  prepareChapterThree();
  makeNavigation();
  rewindStory(chapterThreeStart);
}

function restartChapterTwo() {
  prepareChapterTwo();
  makeNavigation();
  rewindStory(chapterTwoStart);
}

function reset() {
  narrativeRandom = randomForStory();
  const lineup = selectEncounters(narrativeRandom);
  pages = makePages(lineup);
  chapterTwoStart = pages.length;
  prepareChapterTwo();
  story = createMarket({ merchants: [{ id: PLAYER_ID }, ...lineup] });
  transactions = [];
  prediction = null;
  furthest = 0;
  resetMarket();
  makeNavigation();
  const count = market.agents.length;
  text('prediction-intro', `开市时有 ${count} 名商人。每季度交易两轮。到了季末，每人随机找一位商人比较这季的收益。如果对方赚得更多，就学对方的做法。`);
  text('market-parameters', `${count} 名商人 · 每季度两轮 · 共六季度`);
  goTo(0);
}

const marketGuide = chartGuide($('market-guide'), [
  {
    target: () => $('strategy-history').closest('figure'),
    text: () => '每个格子对应一位商人。同一个位置翻成另一种颜色和字样，表示那位商人学了当季赚得更多的同行。',
  },
  {
    target: () => $('rate-chart').closest('figure'),
    anchor: () => $('rate-chart').closest('.chart-grid'),
    text: () => '发货率看的是每次交易里有多少次出手交出了真货。季末策略人数已经改变，它们会影响下一季的买卖。',
  },
  {
    target: () => $('wealth-chart').closest('figure'),
    anchor: () => $('wealth-chart').closest('.chart-grid'),
    text: () => '市场总财富把所有商人的钱包加在一起。对照发货率，看看明明还有人在开市，财富为何逐渐涨不动。',
  },
]);

const landscape = phoneLandscape($('exit-landscape'));
$('start').addEventListener('click', () => {
  advance();
  landscape.enter();
});
$('next').addEventListener('click', () => advance());
$('reset').addEventListener('click', () => {
  if (pages[pageIndex].chapter === 6) restartSandbox();
  else if (pages[pageIndex].chapter === 5) restartChapterFive();
  else if (pages[pageIndex].chapter === 4) restartChapterFour();
  else if (pages[pageIndex].chapter === 3) restartChapterThree();
  else if (pages[pageIndex].chapter === 2) restartChapterTwo();
  else reset();
});
for (const [index, { menu }] of chapterMenu.entries()) {
  $(menu).addEventListener('toggle', () => {
    if (index === browsingChapter) openedDirectory = $(menu).open;
  });
}
for (const [id, direction] of [['chapter-prev', -1], ['chapter-next', 1]]) {
  $(id).addEventListener('click', () => {
    if ($(id).disabled) return;
    openedDirectory = $(chapterMenu[browsingChapter].menu).open;
    browsingChapter += direction;
    renderNavigation();
    if ($(id).disabled) $(chapterMenu[browsingChapter].menu).querySelector('summary').focus();
  });
}
$('ship').addEventListener('click', () => choose(SHIP));
$('stone').addEventListener('click', () => choose(STONE));
$('skip').addEventListener('click', () => { if (pendingReveal) advance(false); });
$('prediction-form').addEventListener('submit', event => {
  event.preventDefault();
  if (pages[pageIndex].kind !== 'prediction' || prediction) return;
  const selected = new FormData(event.currentTarget).get('strategy');
  if (!selected || !Object.hasOwn(records[0].counts, selected)) return;
  prediction = selected;
  advance();
});
$('prediction-return').addEventListener('click', () => advance());
$('step-season').addEventListener('click', () => runTo());
$('run-seasons').addEventListener('click', () => runTo(SEASONS));
$('reset-market').addEventListener('click', () => {
  if (pages[pageIndex].kind !== 'market' || pageIndex < furthest) return;
  resetMarket();
  renderMarket();
  focus('step-season');
});
$('lesson-next').addEventListener('click', () => { if (market.quarter === SEASONS) advance(); });
$('to-coda').addEventListener('click', () => advance());
reduce.addEventListener('change', event => {
  if (!event.matches) return;
  if (pendingReveal) advance(false);
  else stopMotion();
});

const updateMusic = installMusic($('background-music'), $('finale-music'), $('season-music'), $('music-toggle'));
installSound($('sound-toggle'), document.querySelector('.shell'));
reset();
