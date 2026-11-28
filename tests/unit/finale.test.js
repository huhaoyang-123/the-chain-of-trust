import assert from 'node:assert/strict';
import { test } from 'node:test';
import { manuscript } from '../../src/content/finale.js';
import {
  forkProbability, isWinningStone, ledgerDefaults, preferredBranch, recorderScores, simulateFork, simulateRecorders, trialConsensus,
} from '../../src/simulation/consensus.js';
import { runSandbox, sandboxSettings } from '../../src/simulation/sandbox.js';

test('the winter and spring manuscript contains every numbered beat', () => {
  assert.equal(Object.keys(manuscript).length, 14);
  assert.equal(manuscript['5-2'].length, 3);
  assert.equal(manuscript['终-2'].length, 3);
  assert.match(manuscript['终-3'][0], /背着木箱/);
  assert.deepEqual([0, 1, 2, 3, 4].map(isWinningStone), [false, false, false, false, true]);
});

test('recorders imitate better returns, fees reduce merchant net and strong penalties shrink admission', () => {
  const low = simulateRecorders({ reward: 1, penalty: 0 }).at(-1);
  const balanced = simulateRecorders(ledgerDefaults).at(-1);
  const high = simulateRecorders({ reward: 10, penalty: 10 }).at(-1);
  assert.equal(low.counts.honest, 0);
  assert.equal(balanced.counts.honest, 18);
  assert.equal(balanced.merchantNet, 14);
  assert.equal(high.participants, 6);
  assert.equal(high.merchantNet, -16);
  assert.ok(high.concentration > balanced.concentration);
  const below = recorderScores(ledgerDefaults, 7 / 24);
  const above = recorderScores(ledgerDefaults, 8 / 24);
  assert.ok(below.sleeve < below.honest && above.sleeve > above.honest);
});

test('the fork uses equal-work valid pages and extra confirmations help only below half', () => {
  assert.ok(forkProbability(.45, 6) < forkProbability(.45, 1));
  assert.equal(forkProbability(.51, 12), 1);
  assert.equal(forkProbability(.5, 0), 1);
  const changed = simulateFork({ share: .51, rules: { ...ledgerDefaults, cap: true }, ticket: .99 });
  assert.equal(changed.names, 3);
  assert.equal(Math.round(changed.sharePerName * 100), 17);
  assert.equal(changed.privatePages.length, changed.publicPages.length + 1);
  assert.equal(preferredBranch(changed.publicPages, changed.privatePages), changed.privatePages);
  const forged = [...changed.privatePages, { valid: false }];
  assert.equal(preferredBranch(changed.publicPages, forged), changed.publicPages);
  assert.equal(preferredBranch(changed.publicPages, changed.publicPages.slice()), changed.publicPages);
});

test('five-season trial separates low rewards, commerce delays and genuine resistance', () => {
  const legacy = trialConsensus({ ...ledgerDefaults, cap: true });
  const rules = { ...ledgerDefaults, cap: true, realCost: true };
  const protectedRun = trialConsensus(rules);
  assert.ok(legacy.rounds.slice(-2).every(round => round.success));
  assert.deepEqual(legacy.rounds.map(round => round.ticket), protectedRun.rounds.map(round => round.ticket));
  assert.equal(protectedRun.passed, true);
  assert.ok(Object.values(protectedRun.checks).every(Boolean));
  assert.equal(legacy.checks.security, false);
  assert.ok(protectedRun.rounds.slice(-3).every(round => !round.success));
  const commercialDelay = trialConsensus({ ...rules, small: 8 });
  assert.equal(commercialDelay.passed, false);
  assert.equal(commercialDelay.checks.smallOrders, false);
  assert.equal(trialConsensus({ ...rules, reward: 1, penalty: 0 }).passed, false);
});

test('each sandbox challenge can fail at the start and be solved by changing actual rules', () => {
  const changes = {
    cheats: { ledger: 'ink', deposit: 4, cabinet: { escrow: true } },
    broker: {
      cabinet: { escrow: true },
      consensus: { ...ledgerDefaults, reward: 1, realCost: true, large: 12 },
    },
    goods: { ledger: 'ink', deposit: 5, cabinet: { escrow: true, timeout: true } },
  };
  for (const [scenario, patch] of Object.entries(changes)) {
    const settings = sandboxSettings(scenario);
    assert.equal(runSandbox(settings).passed, false);
    const rules = { ...settings, ...patch };
    const run = runSandbox(rules);
    assert.equal(run.passed, true, scenario);
    assert.deepEqual(runSandbox(rules), run);
    assert.equal(run.history.length, 7);
    assert.ok(run.operatingGain > 0);
  }
});

test('sandbox tracks real admissions, frozen goods, rewrites and all three endings', () => {
  const free = sandboxSettings('free');
  const normal = runSandbox(free);
  const frozen = runSandbox({ ...free, cabinet: { escrow: true } });
  const resilient = runSandbox({ ...free, counts: [20, 0, 0, 0, 0], ledger: 'ink', deposit: 10 });
  assert.equal(normal.ending, 'collapse');
  assert.equal(frozen.ending, 'quiet');
  assert.equal(resilient.ending, 'prosper');
  assert.equal(normal.endingChecks.tradeCollapsed, true);
  assert.equal(frozen.endingChecks.noFrozenGoods, false);
  assert.equal(resilient.endingChecks.tradeActive, true);
  assert.equal(resilient.endingChecks.profitable, true);
  assert.equal(resilient.history.at(-1).capitalInflow, 0);
  assert.ok(frozen.history.at(-1).frozen > 0);
  assert.ok(normal.history.flatMap(row => row.events).some(event => event.type === 'rewrite'));
  assert.ok(normal.history.flatMap(row => row.events).some(event => event.type === 'newcomers'));
  assert.equal(normal.history.slice(1).reduce((sum, row) => sum + row.gain, 0), normal.operatingGain);
  assert.throws(() => runSandbox({ ...free, counts: [21, 0, 0, 0, 0] }), RangeError);
});
