import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { coda, dispersal, dispersalNote, elderClosing, elderOpening, encounters, prologue,
  reality, seasonNotes, selectEncounters, tradeRules, walletNote, walletNotes } from '../../src/content/level-one.js';
import { levelOneMarket } from '../../src/content/prototype.js';
import { advanceQuarter, createMarket } from '../../src/simulation/market.js';
import { createRandom } from '../../src/simulation/random.js';
import { SHIP, STONE } from '../../src/simulation/trade.js';

test('preserves the revised authored paragraphs and all eight trade branches', () => {
  const manuscript = readFileSync(new URL('../../docs/design/game-design.md', import.meta.url), 'utf8')
    .split('### 第 1 关：陌生人的集市')[1].split('### 第 2 关：公示牌')[0];
  for (const text of [
    ...prologue, ...tradeRules, ...encounters.flatMap(entry => [entry.story, ...entry.outcomes]),
    ...walletNotes.flat(), dispersal, ...elderOpening, ...seasonNotes, elderClosing, ...coda, reality,
  ]) assert.ok(manuscript.includes(text), text);
});

test('keeps two fixed traders and samples distinct strangers; picks a wallet note for the actual moves', () => {
  const seen = new Set();
  for (let seed = 0; seed < 50; seed += 1) {
    const ids = selectEncounters(createRandom(seed)).map(encounter => encounter.id);
    assert.deepEqual(ids.slice(0, 2), ['stranger', 'basket']);
    assert.equal(ids.length, 5);
    assert.equal(new Set(ids).size, 5);
    for (const id of ids) seen.add(id);
  }
  assert.deepEqual(seen, new Set(encounters.map(encounter => encounter.id)));
  const eventFor = (...moves) => ({ traders: moves.map(move => ({ move })) });
  const outcomes = [[SHIP, SHIP], [SHIP, STONE], [STONE, SHIP], [STONE, STONE]];
  for (const [index, moves] of outcomes.entries()) {
    const last = { nextInt: limit => limit - 1 };
    assert.equal(walletNote(eventFor(...moves), last), walletNotes[index].at(-1));
  }

  const trades = [STONE, SHIP, SHIP, SHIP, SHIP].map((move, index) => ({
    encounter: encounters[index], event: eventFor(move, STONE),
  }));
  assert.match(dispersalNote(trades, 14, 10), /比来时多了/);
  assert.doesNotMatch(dispersalNote(trades, 14, 10), /压了压帽檐|杏花|水桶/);
});

test('replays the six-quarter, twenty-merchant example against the acceptance figures', () => {
  let market = createMarket(levelOneMarket);
  assert.equal(market.agents.length, 20);
  const rows = [];
  for (let quarter = 1; quarter <= 6; quarter += 1) {
    const result = advanceQuarter(market);
    market = result.market;
    const { shipmentRate, netIncome, totalWealth, counts } = result.metrics;
    rows.push([shipmentRate, netIncome, totalWealth, counts['always-stone']]);
  }
  assert.deepEqual(rows, [
    [0.75, 60, 260, 12], [0.4, 32, 292, 15], [0.225, 18, 310, 19],
    [0.05, 4, 314, 20], [0, 0, 314, 20], [0, 0, 314, 20],
  ]);
});
