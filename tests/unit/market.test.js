import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classroomMarket, demoMerchants } from '../../src/content/prototype.js';
import { advanceQuarter, createMarket, settleTrade, visibleMoves } from '../../src/simulation/market.js';
import { SHIP, STONE, resolvePayoffs } from '../../src/simulation/trade.js';
import { STRATEGIES, decideMove } from '../../src/strategies/decide.js';

test('settles the four original payoff cells and rejects invalid moves', () => {
  assert.deepEqual(resolvePayoffs(SHIP, SHIP), [2, 2]);
  assert.deepEqual(resolvePayoffs(SHIP, STONE), [-1, 3]);
  assert.deepEqual(resolvePayoffs(STONE, SHIP), [3, -1]);
  assert.deepEqual(resolvePayoffs(STONE, STONE), [0, 0]);
  assert.throws(() => resolvePayoffs('skip', SHIP), RangeError);
});

test('uses each strategy’s intended scope and sequence', () => {
  assert.equal(decideMove(STRATEGIES.SHIP, [STONE]), SHIP);
  assert.equal(decideMove(STRATEGIES.STONE, []), STONE);
  assert.equal(decideMove(STRATEGIES.RECIPROCATE, []), SHIP);
  assert.equal(decideMove(STRATEGIES.RECIPROCATE, [STONE, SHIP]), SHIP);
  assert.equal(decideMove(STRATEGIES.GRUDGE, []), SHIP);
  assert.equal(decideMove(STRATEGIES.GRUDGE, [STONE, SHIP]), STONE);
});

test('Zhou chooses independently and reset restores the initial snapshot', () => {
  const initial = createMarket({ merchants: demoMerchants });
  const first = settleTrade(initial, 'player', 'zhou', STONE);
  assert.deepEqual(first.event.traders.map(({ move, wallet }) => [move, wallet]),
    [[STONE, 13], [SHIP, 9]]);
  const afterReset = createMarket({ merchants: demoMerchants });
  assert.deepEqual(afterReset, initial);
  assert.deepEqual(settleTrade(afterReset, 'player', 'zhou', STONE), first);
  assert.throws(() => settleTrade(initial, 'player', 'player', SHIP), RangeError);
});

test('first-time merchants react differently to public and private history', () => {
  const merchants = [...demoMerchants, { id: 'fu', strategy: STRATEGIES.RECIPROCATE }];
  for (const publicHistory of [false, true]) {
    const start = createMarket({ merchants, publicHistory });
    const { market } = settleTrade(start, 'player', 'zhou', STONE);
    assert.deepEqual(visibleMoves(market, 'fu', 'player'), publicHistory ? [STONE] : []);
    const trip = settleTrade(market, 'player', 'fu', SHIP);
    assert.equal(trip.event.traders[1].move, publicHistory ? STONE : SHIP);
    assert.equal(trip.event.traders[0].wallet, publicHistory ? 12 : 15);
    const repeated = settleTrade(trip.market, 'player', 'fu', STONE);
    assert.equal(repeated.event.traders[1].move, SHIP);
  }
});

test('separates quarterly score from accumulated wealth and preserves ties', () => {
  const initial = createMarket({
    merchants: ['a', 'b', 'c', 'd'].map(id => ({ id, strategy: STRATEGIES.SHIP })),
  });
  const first = advanceQuarter(initial);
  const second = advanceQuarter(first.market);
  assert.equal(first.metrics.totalWealth, 56);
  assert.equal(second.metrics.totalWealth, 72);
  assert.deepEqual(second.metrics.scores, { a: 4, b: 4, c: 4, d: 4 });
  assert.equal(first.metrics.shipmentRate, 1);
  assert.equal(first.events.filter(event => event.type === 'strategyChanged').length, 0);
  assert.equal(initial.trades.length, 0);
});

function runSeasons(publicHistory) {
  let market = createMarket({ ...classroomMarket, publicHistory });
  const seasons = [];
  for (let quarter = 0; quarter < 6; quarter += 1) {
    const result = advanceQuarter(market);
    seasons.push(result);
    market = result.market;
  }
  return seasons;
}

test('replays six seasons and pairs both information modes on the same schedule', () => {
  const privateSeasons = runSeasons(false);
  assert.deepEqual(runSeasons(false), privateSeasons);
  const publicSeasons = runSeasons(true);

  const pairs = season => season.events.filter(event => event.type === 'tradeResolved')
    .map(event => event.traders.map(trader => trader.id));
  assert.deepEqual(publicSeasons.map(pairs), privateSeasons.map(pairs));
  for (const season of publicSeasons) {
    assert.equal(season.metrics.counts[STRATEGIES.SHIP] +
      season.metrics.counts[STRATEGIES.STONE] +
      season.metrics.counts[STRATEGIES.RECIPROCATE] +
      season.metrics.counts[STRATEGIES.GRUDGE], 12);
    assert.equal(pairs(season).length, 12);
    for (const round of [0, 1]) {
      assert.equal(new Set(pairs(season).slice(round * 6, round * 6 + 6).flat()).size, 12);
    }
  }
  assert.notDeepEqual(publicSeasons.map(season => season.metrics),
    privateSeasons.map(season => season.metrics));
});

test('imitation uses the original strategy of a higher-scoring peer', () => {
  const start = createMarket(classroomMarket);
  const result = advanceQuarter(start);
  const changes = result.events.filter(event => event.type === 'strategyChanged');
  assert.ok(changes.length > 0);
  for (const event of changes) {
    assert.ok(result.metrics.scores[event.peerId] > result.metrics.scores[event.merchantId]);
    assert.equal(event.strategy, start.agents.find(merchant => merchant.id === event.peerId).strategy);
  }
});
