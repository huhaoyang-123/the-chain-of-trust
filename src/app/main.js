import '../ui/market.css';
import { CODA, PROLOGUE, SEASONS, encounters, storyMarket, tradeStory } from '../content/level-one.js';
import { PLAYER_ID, classroomMarket } from '../content/prototype.js';
import { advanceQuarter, createMarket, settleTrade } from '../simulation/market.js';
import { SHIP, STONE } from '../simulation/trade.js';
import { merchantArrival, merchantResponse, uncoverParcels } from '../ui/motion.js';
import { initialMetrics, marketReflection, predictionFeedback, renderObservatory, renderPredictionOptions } from '../ui/observatory.js';

const $ = id => document.getElementById(id);
const root = import.meta.env.BASE_URL;
const asset = name => `${root}assets/level-one/${name}.webp`;
const scenicImage = $('scene-bg');
const stage = $('stage');
const merchant = $('merchant');
const covers = [...stage.querySelectorAll('.covering')];
const reveals = [...stage.querySelectorAll('.reveal')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const goods = { basket: 'fruit', cart: 'cloth', fisher: 'rope' };
let phase = 'cover';
let at = 0;
let story;
let market;
let records;
let prediction = null;
let action = null;
let animations = [];

const text = (id, value) => { $(id).textContent = value; };
const visible = (id, yes) => { $(id).hidden = !yes; };
const amount = n => n > 0 ? `+${n}` : String(n).replace('-', '−');
const nameOfMove = move => move === SHIP ? '发货' : '发石头';

function stopMotion() {
  for (const animation of animations) animation.cancel();
  animations = [];
}

function focus(id) {
  const element = $(id);
  element.focus({ preventScroll: true });
  const { top, bottom } = element.getBoundingClientRect();
  if (top < 0 || bottom > window.innerHeight) {
    element.scrollIntoView({ block: 'nearest' });
  }
}

function setPage(to) {
  phase = to;
  visible('theatre', !['prediction', 'market', 'lesson'].includes(to));
  visible('market-prediction', to === 'prediction');
  visible('observatory', to === 'market');
  visible('lesson', to === 'lesson');
  visible('masthead', to !== 'cover');
  visible('trade-rules', to === 'prologue');
  window.scrollTo(0, 0);
}

function showStage(scene, showCast = false) {
  stage.dataset.scene = scene;
  scenicImage.src = asset(scene === 'coda' ? 'dusk' : 'dawn');
  visible('cast', showCast);
  visible('cover-title', scene === 'cover');
  visible('story-strip', scene !== 'cover');
}

function tell(title, copy, speech = '') {
  text('scene-title', title);
  text('story', copy);
  text('speech', speech);
  visible('speech', Boolean(speech));
}

function actions({ choose = false, skip = false, next = '' } = {}) {
  visible('choices', choose);
  visible('action-prompt', choose);
  visible('skip', skip);
  visible('next', Boolean(next));
  text('next', next);
}

function reset() {
  action = null;
  stopMotion();
  at = 0;
  story = createMarket(storyMarket);
  market = null;
  records = null;
  prediction = null;
  setPage('cover');
  showStage('cover');
  focus('start');
}

function showPrologue() {
  setPage('prologue');
  showStage('prologue');
  tell('第一章：陌生人的集市', PROLOGUE);
  visible('trade-result', false);
  visible('wallet', false);
  actions({ next: '走到石台 →' });
  if (!reduce.matches && typeof $('story').animate === 'function') {
    animations = [$('narration').animate([
      { opacity: 0, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 310, easing: 'ease-out' })];
  }
  focus('scene-title');
}

function showEncounter() {
  action = null;
  stopMotion();
  const encounter = encounters[at];
  setPage('choice');
  showStage('trade', true);
  merchant.src = asset(encounter.id);
  merchant.dataset.merchant = encounter.id;
  for (const cover of covers) cover.hidden = false;
  for (const item of reveals) item.hidden = true;
  tell(`第 ${at + 1} 笔 · ${encounter.name}`, encounter.story, encounter.greeting);
  text('player-wallet', story.agents[0].wallet);
  visible('wallet', true);
  visible('trade-result', false);
  actions({ choose: true });
  if (!reduce.matches && typeof merchant.animate === 'function') {
    animations = [merchantArrival(merchant, encounter.id)];
  }
  focus('scene-title');
}

function showResult(current, withMotion) {
  if (phase !== 'reveal' || action !== current) return;
  stopMotion();
  phase = 'result';
  const { event, encounter } = current;
  const [player, other] = event.traders;
  const coverLabel = other.move === SHIP ? encounter.cargo ?? '货物' : '石头';
  reveals[0].src = asset(player.move === SHIP ? 'goods' : 'stone');
  reveals[1].src = asset(other.move === SHIP ? goods[encounter.id] ?? 'goods' : 'stone');
  for (const cover of covers) cover.hidden = true;
  for (const item of reveals) item.hidden = false;
  tell(`第 ${at + 1} 笔 · ${encounter.name}`, tradeStory(encounter, player.move));
  text('player-wallet', player.wallet);
  text('trade-result',
    `你${nameOfMove(player.move)}，${amount(player.delta)} 铜币。对方包里是${coverLabel}，${amount(other.delta)} 铜币。两人净收益合计 ${amount(player.delta + other.delta)}。`);
  visible('trade-result', true);
  actions({ next: at + 1 < encounters.length ? '下一位 →' : '散集 →' });
  if (withMotion && !reduce.matches) {
    animations = [merchantResponse(merchant, encounter.id, player.move === SHIP)];
  }
  focus('next');
}

async function choose(move) {
  if (phase !== 'choice') return;
  const encounter = encounters[at];
  const { market: next, event } = settleTrade(story, PLAYER_ID, encounter.id, move);
  story = next;
  const current = { event, encounter };
  action = current;
  stopMotion();
  phase = 'reveal';
  visible('speech', false);
  if (reduce.matches || typeof merchant.animate !== 'function') {
    showResult(current, false);
    return;
  }
  actions({ skip: true });
  focus('skip');
  animations = uncoverParcels(covers);
  await Promise.allSettled(animations.map(animation => animation.finished));
  showResult(current, true);
}

function showClosingMarket() {
  stopMotion();
  setPage('market-intro');
  showStage('prologue');
  const balance = story.agents[0].wallet;
  tell('散集', `集市散了。你数了数钱包，五笔交易后还剩 ${balance} 枚铜币。长老在石台边拨着算盘，把这一个季度所有商人的账都算了出来。赚得少的人开始学赚得多的人。`);
  visible('wallet', true);
  visible('trade-result', false);
  actions({ next: '看集市演化 →' });
  focus('scene-title');
}

function resetMarket() {
  market = createMarket(classroomMarket);
  records = [initialMetrics(market)];
}

function showPrediction() {
  resetMarket();
  setPage('prediction');
  renderPredictionOptions(records[0].counts);
  focus('prediction-title');
}

function renderMarket() {
  renderObservatory(records);
  const feedback = predictionFeedback(records.at(-1), prediction);
  text('prediction-heading', feedback.heading);
  text('prediction-result', feedback.copy);
}

function startMarket(event) {
  event.preventDefault();
  if (phase !== 'prediction') return;
  const selected = new FormData(event.currentTarget).get('strategy');
  if (!selected || !Object.hasOwn(records[0].counts, selected)) return;
  prediction = selected;
  setPage('market');
  renderMarket();
  focus('market-title');
}

function runTo(target = (market?.quarter ?? 0) + 1) {
  if (phase !== 'market') return;
  while (market.quarter < Math.min(target, SEASONS)) {
    const { market: next, metrics } = advanceQuarter(market);
    market = next;
    records.push(metrics);
  }
  renderMarket();
  if (market.quarter === SEASONS) focus('prediction-feedback');
}

function finish() {
  if (phase !== 'market' || market.quarter !== SEASONS) return;
  setPage('lesson');
  text('lesson-result', marketReflection(records));
  focus('lesson-title');
}

function showCoda() {
  if (phase !== 'lesson') return;
  setPage('coda');
  showStage('coda');
  tell('空白的木牌', CODA);
  visible('wallet', false);
  visible('trade-result', false);
  actions({ next: '再玩一次 ↻' });
  focus('scene-title');
}

function advance() {
  switch (phase) {
    case 'prologue': showEncounter(); break;
    case 'result':
      if (at + 1 < encounters.length) { at += 1; showEncounter(); }
      else showClosingMarket();
      break;
    case 'market-intro': showPrediction(); break;
    case 'coda': reset(); break;
  }
}

$('start').addEventListener('click', showPrologue);
$('next').addEventListener('click', advance);
$('reset').addEventListener('click', reset);
$('ship').addEventListener('click', () => choose(SHIP));
$('stone').addEventListener('click', () => choose(STONE));
$('skip').addEventListener('click', () => showResult(action, false));
$('prediction-form').addEventListener('submit', startMarket);
$('step-season').addEventListener('click', () => runTo());
$('run-seasons').addEventListener('click', () => runTo(SEASONS));
$('reset-market').addEventListener('click', () => {
  if (phase !== 'market') return;
  resetMarket();
  renderMarket();
  focus('step-season');
});
$('lesson-next').addEventListener('click', finish);
$('to-coda').addEventListener('click', showCoda);
reduce.addEventListener('change', event => {
  if (!event.matches) return;
  stopMotion();
  showResult(action, false);
});

reset();
