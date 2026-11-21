import '../ui/market.css';
import { PLAYER_ID, ZHOU_ID, demoMerchants } from '../content/prototype.js';
import { createMarket, settleTrade } from '../simulation/market.js';
import { SHIP, STONE, resolvePayoffs } from '../simulation/trade.js';
import { moveParcels, reactToTrade } from '../ui/motion.js';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const choices = byId('choices');
const replay = byId('replay');
const skip = byId('skip');
const [ship, stone] = [byId('ship'), byId('stone')];
const replayButton = byId('play-again');
const parcels = [byId('player-parcel'), byId('zhou-parcel')];
const merchant = byId('merchant');
const coins = byId('coins').children;
const payouts = stage.querySelectorAll('.payout-floats span');
const payoffCells = [...document.querySelectorAll('[data-pair]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const amount = value => value > 0 ? `+${value}` : String(value).replace('-', '−');
const label = move => move === SHIP ? '发货' : '发石头';

let trial = freshTrial();
let animations = [];

function freshTrial() {
  return { market: createMarket({ merchants: demoMerchants }), phase: 'ready', event: null };
}

function stopAnimations() {
  for (const animation of animations) animation.cancel();
  animations = [];
}

function updateReceipt(title, description) {
  byId('result-title').textContent = title;
  byId('result-body').textContent = description;
}

function renderReady() {
  stopAnimations();
  stage.dataset.phase = 'ready';
  for (const parcel of parcels) parcel.dataset.item = 'closed';
  for (const cell of payoffCells) cell.classList.remove('chosen');
  byId('dialogue').textContent = '客官，咱们一起开包吧。';
  byId('player-wallet').textContent = trial.market.agents[0].wallet;
  byId('zhou-wallet').textContent = trial.market.agents[1].wallet;
  updateReceipt('等待交易', '开包后，这里会记下双方的选择和收益。');
  choices.hidden = false;
  replay.hidden = true;
  skip.hidden = true;
  ship.disabled = false;
  stone.disabled = false;
}

function showResult(active, playReaction) {
  if (trial !== active || active.phase !== 'revealing') return;
  stopAnimations();
  active.phase = 'settled';
  stage.dataset.phase = 'settled';
  const [player, zhou] = active.event.traders;
  parcels[0].dataset.item = player.move;
  parcels[1].dataset.item = zhou.move;
  byId('player-wallet').textContent = player.wallet;
  byId('zhou-wallet').textContent = zhou.wallet;
  byId('dialogue').textContent = player.move === SHIP ? '好买卖！下回再来。' : '咦？这包怎么这么沉！';
  updateReceipt(
    player.move === SHIP ? '双方都交了货' : '你给了老周一块石头',
    `你${label(player.move)}，${amount(player.delta)} 铜币。老周${label(zhou.move)}，${amount(zhou.delta)} 铜币。两人的铜币合计变化 ${amount(player.delta + zhou.delta)}。`,
  );
  document.querySelector(`[data-pair="${player.move}-${zhou.move}"]`)?.classList.add('chosen');
  const restoreFocus = document.activeElement === skip || choices.contains(document.activeElement) ||
    document.activeElement === document.body;
  choices.hidden = true;
  replay.hidden = false;
  skip.hidden = true;
  if (restoreFocus) replayButton.focus();
  if (playReaction && !reducedMotion.matches) {
    [player, zhou].forEach(({ delta }, index) => {
      payouts[index].textContent = amount(delta);
      payouts[index].dataset.loss = delta < 0 ? 'yes' : 'no';
    });
    animations = reactToTrade(parcels, merchant, coins, payouts, player.move);
  }
}

async function choose(move) {
  if (trial.phase !== 'ready') return;
  const active = trial;
  const result = settleTrade(active.market, PLAYER_ID, ZHOU_ID, move);
  active.phase = 'revealing';
  active.market = result.market;
  active.event = result.event;
  stage.dataset.phase = 'revealing';
  ship.disabled = true;
  stone.disabled = true;
  if (reducedMotion.matches || typeof parcels[0].animate !== 'function') {
    showResult(active, false);
    return;
  }
  byId('dialogue').textContent = '一、二……开包！';
  updateReceipt('正在开包', '两边的包裹已经交到桌上。');
  skip.hidden = false;
  skip.focus();
  animations = moveParcels(parcels);
  await Promise.allSettled(animations.map(animation => animation.finished));
  showResult(active, true);
}

function reset() {
  trial = freshTrial();
  renderReady();
  ship.focus();
}

ship.addEventListener('click', () => choose(SHIP));
stone.addEventListener('click', () => choose(STONE));
skip.addEventListener('click', () => showResult(trial, false));
byId('reset').addEventListener('click', reset);
replayButton.addEventListener('click', reset);
reducedMotion.addEventListener('change', event => {
  if (!event.matches) return;
  stopAnimations();
  showResult(trial, false);
});

for (const cell of payoffCells) {
  const [first, second] = cell.dataset.pair.split('-');
  cell.textContent = resolvePayoffs(first, second).map(amount).join(' / ');
}
renderReady();
