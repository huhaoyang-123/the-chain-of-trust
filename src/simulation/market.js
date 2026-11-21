import { STRATEGIES, decideMove } from '../strategies/decide.js';
import { createRandom, shuffled } from './random.js';
import { SHIP, resolvePayoffs } from './trade.js';

const strategyIds = Object.values(STRATEGIES);

export function createMarket({ merchants, seed = 20261121, publicHistory = false }) {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('The seed must be an unsigned 32-bit integer.');
  }
  if (!Array.isArray(merchants) || merchants.length < 2 ||
      new Set(merchants.map(merchant => merchant.id)).size !== merchants.length) {
    throw new RangeError('A market needs at least two unique merchant IDs.');
  }

  const agents = merchants.map(({ id, strategy = null, wallet = 10 }) => {
    if (typeof id !== 'string' || !id || !Number.isSafeInteger(wallet) ||
        (strategy !== null && !strategyIds.includes(strategy))) {
      throw new RangeError('Invalid merchant configuration.');
    }
    return { id, strategy, wallet };
  });
  return { agents, publicHistory, seed, randomState: seed, quarter: 0, trades: [] };
}

export function visibleMoves(market, observerId, opponentId) {
  const moves = [];
  for (const event of market.trades) {
    const opponent = event.traders.find(trader => trader.id === opponentId);
    const sawTrade = market.publicHistory || event.traders.some(trader => trader.id === observerId);
    if (opponent && sawTrade) moves.push(opponent.move);
  }
  return moves;
}

export function settleTrade(market, firstId, secondId, playerMove) {
  const first = market.agents.find(merchant => merchant.id === firstId);
  const second = market.agents.find(merchant => merchant.id === secondId);
  if (!first || !second || first === second) {
    throw new RangeError('A trade needs two different merchants in the market.');
  }
  if (second.strategy === null || (first.strategy === null) !== (playerMove !== undefined)) {
    throw new RangeError('Only the first trader may submit a player choice.');
  }

  // Both decisions read the same pre-trade snapshot.
  const firstMove = playerMove ?? decideMove(first.strategy, visibleMoves(market, firstId, secondId));
  const secondMove = decideMove(second.strategy, visibleMoves(market, secondId, firstId));
  const [firstDelta, secondDelta] = resolvePayoffs(firstMove, secondMove);
  const event = {
    id: market.trades.length + 1,
    type: 'tradeResolved',
    quarter: market.quarter,
    traders: [
      { id: firstId, move: firstMove, delta: firstDelta, wallet: first.wallet + firstDelta },
      { id: secondId, move: secondMove, delta: secondDelta, wallet: second.wallet + secondDelta },
    ],
  };
  const agents = market.agents.map(merchant => {
    const update = event.traders.find(trader => trader.id === merchant.id);
    return update ? { ...merchant, wallet: update.wallet } : merchant;
  });
  return { market: { ...market, agents, trades: [...market.trades, event] }, event };
}

export function advanceQuarter(market) {
  const size = market.agents.length;
  if (size % 2 || market.agents.some(merchant => merchant.strategy === null)) {
    throw new RangeError('Send an even number of automated merchants to the seasonal market.');
  }

  const random = createRandom(market.randomState);
  const scores = new Map(market.agents.map(merchant => [merchant.id, 0]));
  const events = [];
  let next = { ...market, quarter: market.quarter + 1 };
  let shipments = 0;
  for (let round = 0; round < 2; round += 1) {
    const paired = shuffled(market.agents, random);
    for (let index = 0; index < size; index += 2) {
      const result = settleTrade(next, paired[index].id, paired[index + 1].id);
      next = result.market;
      events.push(result.event);
      for (const trader of result.event.traders) {
        scores.set(trader.id, scores.get(trader.id) + trader.delta);
        if (trader.move === SHIP) shipments += 1;
      }
    }
  }

  const counts = Object.fromEntries(strategyIds.map(strategy => [strategy, 0]));
  const agents = next.agents.map((merchant, index) => {
    const peerIndex = random.nextInt(size - 1);
    const peer = market.agents[peerIndex < index ? peerIndex : peerIndex + 1];
    const adoptsPeer = scores.get(peer.id) > scores.get(merchant.id);
    const strategy = adoptsPeer ? peer.strategy : merchant.strategy;
    counts[strategy] += 1;
    if (strategy !== merchant.strategy) {
      events.push({ type: 'strategyChanged', merchantId: merchant.id, peerId: peer.id, strategy });
    }
    return { ...merchant, strategy };
  });

  const metrics = {
    type: 'quarterEnded',
    quarter: next.quarter,
    totalWealth: agents.reduce((sum, merchant) => sum + merchant.wallet, 0),
    netIncome: [...scores.values()].reduce((sum, score) => sum + score, 0),
    shipmentRate: shipments / (2 * size),
    scores: Object.fromEntries(scores),
    counts,
  };
  return {
    market: { ...next, agents, randomState: random.state },
    events: [...events, metrics],
    metrics,
  };
}
