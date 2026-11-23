import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runCabinet, sealCabinet, settleCabinet } from '../../src/simulation/cabinet.js';
import { SHIP, STONE } from '../../src/simulation/trade.js';

test('escrow changes the unmatched exchange without changing two honest shipments', () => {
  const old = sealCabinet({});
  const escrow = sealCabinet({ escrow: true });
  assert.deepEqual(settleCabinet(old, SHIP, STONE).payoffs, [-1, 3]);
  assert.deepEqual(settleCabinet(old, STONE, SHIP).payoffs, [3, -1]);
  assert.deepEqual(settleCabinet(escrow, SHIP, STONE), {
    status: 'rejected', payoffs: [0, 0], fee: 1, bondsTaken: 0,
  });
  assert.deepEqual(settleCabinet(escrow, SHIP, SHIP).payoffs, [2, 2]);
  assert.deepEqual(settleCabinet(escrow, SHIP, STONE, true).payoffs, [0, 0]);
  assert.deepEqual(settleCabinet(old, SHIP, STONE, true).payoffs, [-6, 6]);
});

test('only sealed enabled rules execute and the forfeiture is a transfer', () => {
  const draft = { escrow: true, timeout: true, forfeiture: true };
  const report = runCabinet(draft);
  draft.forfeiture = false;
  assert.equal(report.rules.forfeiture, true);
  assert.throws(() => { report.rules.timeout = false; }, TypeError);
  assert.deepEqual(settleCabinet(report.rules, SHIP, STONE, true), {
    status: 'rejected', payoffs: [3, -3], fee: 5, bondsTaken: 3,
  });
  assert.deepEqual(settleCabinet(report.rules, STONE, STONE).payoffs, [0, 0]);
  assert.deepEqual(sealCabinet({ timeout: true, forfeiture: true }), sealCabinet({}));
});

test('waiting parcels freeze across quarters or return without counting a fee twice', () => {
  const open = runCabinet({});
  const frozen = runCabinet({ escrow: true });
  const refundable = runCabinet({ escrow: true, timeout: true });
  assert.equal(open.delay.status, 'no-trade');
  assert.deepEqual(frozen.quarters.map(season => season.pending), [0, 11, 11, 11, 11]);
  assert.deepEqual(refundable.quarters.map(season => season.pending), [0, 0, 0, 0, 0]);
  assert.equal(refundable.quarters[1].returned, 11);
  assert.equal(refundable.quarters[1].fees, 48);
  assert.equal(refundable.quarters[1].wealth, refundable.quarters[0].wealth + 4);
});

test('only passing both attacks and increasing wealth in all five quarters passes the level', () => {
  const plain = runCabinet({});
  assert.equal(plain.guardedOrder, false);
  assert.equal(plain.verdict, 'loose');
  const escrowOnly = runCabinet({ escrow: true });
  assert.equal(escrowOnly.guardedDelay, false);
  assert.equal(escrowOnly.verdict, 'loose');
  const lean = runCabinet({ escrow: true, timeout: true });
  assert.equal(lean.verdict, 'passed');
  assert.deepEqual(lean.quarters.map(season => season.net), [16, 4, 18, 14, 16]);
  assert.equal(lean.quarters.at(-1).wealth, 188);
  assert.equal(lean.fees, 116);
  assert.deepEqual(lean, runCabinet(lean.rules));
  const all = runCabinet({ escrow: true, timeout: true, forfeiture: true });
  assert.equal(all.verdict, 'costly');
  assert.deepEqual([all.guardedDelay, all.guardedOrder, all.growth], [true, true, 0]);
  assert.equal(all.quarters.at(-1).wealth, 14);
  assert.equal(all.fees, 290);
});
