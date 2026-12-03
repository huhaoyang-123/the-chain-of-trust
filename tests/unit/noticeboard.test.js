import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  arrival, beginNoticeMarket, clerk, comparisonConfig, crowd, crowdReaction, inkStory, merchants, noticeMarks, reality,
  resultLine, sealEffect, sealStory, seasonStory, summer,
} from '../../src/content/level-two.js';
import { PLAYER_ID } from '../../src/content/prototype.js';
import { advanceQuarter, createMarket, settleTrade } from '../../src/simulation/market.js';
import { createRandom } from '../../src/simulation/random.js';
import { advanceSeal, inspectSeal, sealDemo } from '../../src/simulation/seal.js';
import { SHIP, STONE } from '../../src/simulation/trade.js';

test('keeps the second chapter written scenes and the five merchant branches in the manuscript', () => {
  const source = readFileSync(new URL('../../docs/design/game-design.md', import.meta.url), 'utf8')
    .split('### 第 2 关：公示牌')[1].split('### 第 3 关：换马甲')[0];
  for (const text of [
    ...arrival, ...clerk, ...merchants.flatMap(actor => [actor.opening, ...actor.branches]),
    ...crowd, ...inkStory, ...seasonStory, ...sealStory, ...sealEffect, ...summer, reality,
  ]) assert.ok(source.includes(text), text);
});

test('records both actions and lets the latest and any red marks drive the two responses', () => {
  const opening = beginNoticeMarket(createRandom(1));
  assert.equal(opening.lineup.length, 6);
  assert.equal(new Set(opening.lineup.map(actor => actor.id)).size, 5);
  assert.equal(noticeMarks(opening.market, 'zhou').length, 6);
  assert.deepEqual(noticeMarks(opening.market, PLAYER_ID), []);

  const first = settleTrade(opening.market, PLAYER_ID, 'zhou', STONE);
  assert.equal(first.event.traders[0].wallet, 13);
  assert.deepEqual(noticeMarks(first.market, 'zhou'), Array(7).fill(SHIP));
  assert.deepEqual(noticeMarks(first.market, PLAYER_ID), [STONE]);
  const afu = settleTrade(first.market, PLAYER_ID, 'afu', SHIP);
  assert.equal(afu.event.traders[1].move, STONE);
  assert.equal(afu.event.traders[0].wallet, 12);
  const repeat = settleTrade(afu.market, PLAYER_ID, 'afu', STONE);
  assert.equal(repeat.event.traders[1].move, SHIP);
  assert.match(resultLine(merchants.find(actor => actor.id === 'afu'), repeat.event), /针线往你手边/);
  assert.equal(settleTrade(afu.market, PLAYER_ID, 'herbalist', SHIP).event.traders[1].move, STONE);
  assert.equal(crowdReaction([STONE]), crowd[0]);
  assert.equal(crowdReaction([STONE, SHIP, STONE, STONE]), crowd[1]);
  assert.equal(crowdReaction(Array(5).fill(STONE)), crowd[2]);
  assert.equal(crowdReaction([SHIP, SHIP]), crowd[3]);
  assert.equal(crowdReaction([STONE, SHIP]), crowd[4]);
});

test('gives each shipment a distinct crowd reaction across all six trading rounds', () => {
  for (let path = 0; path < 2 ** 6; path += 1) {
    const moves = [];
    const seen = new Set();
    for (let round = 0; round < 6; round += 1) {
      const move = path & (1 << round) ? STONE : SHIP;
      moves.push(move);
      const reaction = crowdReaction(moves);
      if (move === STONE) continue;
      assert.ok(reaction, `missing reaction for ${moves.join(', ')}`);
      assert.ok(!seen.has(reaction), `repeated reaction for ${moves.join(', ')}`);
      seen.add(reaction);
    }
  }
});

test('uses the same pairings for all four quarters in the two noticeboard markets', () => {
  const modes = [false, true].map(publicHistory => createMarket({ ...comparisonConfig, publicHistory }));
  const pairings = events => events.filter(event => event.type === 'tradeResolved')
    .map(event => event.traders.map(trader => trader.id));
  let quarter;
  for (let index = 0; index < 4; index += 1) {
    quarter = modes.map(advanceQuarter);
    assert.deepEqual(pairings(quarter[0].events), pairings(quarter[1].events));
    modes.splice(0, 2, ...quarter.map(side => side.market));
  }
  assert.deepEqual(quarter.map(side => [side.metrics.totalWealth, side.metrics.shipmentRate, side.metrics.counts['always-stone']]),
    [[342, .2, 18], [420, .875, 0]]);
});

test('checks changed content, a broken previous seal and a mismatched independent tip in succession', async () => {
  const first = await sealDemo();
  assert.match(first.reference, /^[0-9a-f]{64}$/);
  let result = await inspectSeal(first);
  assert.ok(result.coherent && result.anchored);
  const altered = await advanceSeal(first);
  assert.equal(first.entries[1].moves[0][1], SHIP);
  assert.equal(altered.entries[1].moves[0][1], STONE);
  result = await inspectSeal(altered);
  assert.deepEqual(result.rows.map(row => row.matches), [true, false, false, false, false]);
  assert.equal(result.rows[1].contentMatches, false);
  const resealed = await advanceSeal(altered);
  result = await inspectSeal(resealed);
  assert.equal(result.rows[1].matches, true);
  assert.equal(result.rows[2].linkMatches, false);
  const rebuilt = await advanceSeal(resealed);
  result = await inspectSeal(rebuilt);
  assert.equal(result.coherent, true);
  assert.equal(result.anchored, false);
  assert.equal(rebuilt.reference, first.reference);
});
