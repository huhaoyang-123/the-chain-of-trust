import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { autumn, coffer, depositNotes, emptyStall, identities, newcomers, reality, river,
  settlements, summer, watchman } from '../../src/content/level-three.js';
import { depositPosition, depositSweep, runIdentityMarket, settleNewcomer } from '../../src/simulation/identity-market.js';
import { SHIP, STONE } from '../../src/simulation/trade.js';

test('preserves the chapter three scenes and four newcomer branches from the manuscript', () => {
  const source = readFileSync(new URL('../../docs/design/game-design.md', import.meta.url), 'utf8')
    .split('### 第 3 关：换马甲')[1].split('### 第 4 关：自动铁柜')[0];
  for (const text of [
    ...summer, ...river, ...identities, ...newcomers.flatMap(guest => [guest.opening, ...guest.outcomes]),
    ...emptyStall, ...coffer, ...depositNotes, ...watchman, ...settlements, ...autumn, reality,
  ]) assert.ok(source.includes(text), text);
});

test('a closed package pays nothing, and opening uses the established trade matrix', () => {
  assert.deepEqual(settleNewcomer('decline', SHIP, 12), { declined: true, cash: 12, playerDelta: 0, otherDelta: 0 });
  assert.equal(settleNewcomer(SHIP, STONE, 12).cash, 11);
  assert.equal(settleNewcomer(STONE, SHIP, 12).cash, 15);
  assert.equal(settleNewcomer(SHIP, SHIP, 12).cash, 14);
});

test('the same four seasons expose the cost of refusing or trusting every blank name', () => {
  const trust = runIdentityMarket({ trust: true });
  const refusal = runIdentityMarket({ trust: false });
  assert.equal(trust.openingCapital, refusal.openingCapital);
  assert.deepEqual(trust.seasons.map(row => [row.admitted, row.attempts]), Array.from({ length: 4 }, () => [8, 10]));
  assert.deepEqual(refusal.seasons.map(row => [row.blocked, row.attempts]), Array.from({ length: 4 }, () => [8, 0]));
});

test('deposit 4 admits an honest buyer at the boundary and refunds the full principal', () => {
  const run = runIdentityMarket({ deposit: 4 });
  const opened = run.ledger.find(item => item.type === 'honest' && item.stage === 'open');
  const claim = run.ledger.filter(item => item.id === opened.id);
  assert.deepEqual(claim.map(entry => [entry.stage, entry.cash, entry.amount]), [['open', 0, 4], ['refund', 8, 4]]);
  assert.ok(run.ledger.some(item => item.stage === 'denied' && item.cash === 3));
  const penalty = runIdentityMarket({ deposit: 3 }).seasons[0];
  assert.equal(penalty.captured, 10);
  assert.equal(penalty.compensated, 30);
  for (const chance of [0, 25, 50, 75, 100]) {
    for (const result of depositSweep(chance)) {
      assert.equal(result.totalWealth, result.openingCapital + result.netIncome);
      assert.equal(result.ledger.filter(item => item.stage === 'open').length,
        result.ledger.filter(item => item.stage === 'refund' || item.stage === 'forfeit').length);
    }
  }
});

test('the tested wealth peak rises from 4 to 7 when only half of cheating is caught', () => {
  const basic = depositSweep(100);
  const night = depositSweep(50);
  assert.deepEqual([basic[0].totalWealth, basic[4].totalWealth, basic[10].totalWealth], [788, 964, 772]);
  assert.deepEqual([night[6].expectedProfit, night[7].expectedProfit], [0, -.5]);
  assert.equal(night[7].totalWealth, 836);
  assert.equal(depositPosition(4, basic), 'best');
  assert.equal(depositPosition(2, basic), 'low');
  assert.equal(depositPosition(8, basic), 'high');
  assert.equal(depositPosition(7, night), 'best');
  assert.ok(depositSweep(25).every(run => run.expectedProfit > 0));
  assert.deepEqual(runIdentityMarket({ deposit: 5, capture: 50 }), runIdentityMarket({ deposit: 5, capture: 50 }));
  assert.throws(() => runIdentityMarket({ deposit: 11 }), RangeError);
});
