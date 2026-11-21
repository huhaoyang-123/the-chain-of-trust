import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createContext, runInContext } from 'node:vm';

const manifest = JSON.parse(readFileSync(
  new URL('../docs/research/upstream-manifest.json', import.meta.url), 'utf8',
));

if (process.argv.length !== 3) {
  console.error('Usage: node scripts/verify-upstream.mjs <upstream-checkout>');
  process.exit(1);
}

const checkout = resolve(process.argv[2]);
const git = (...args) => execFileSync('git', ['-C', checkout, ...args], {
  maxBuffer: 8 * 1024 * 1024,
});
assert.equal(git('rev-parse', 'HEAD').toString('utf8').trim(), manifest.commit,
  'Upstream HEAD must match the reviewed commit');

const sources = new Map();
for (const [path, expected] of Object.entries(manifest.files)) {
  const source = git('show', `${manifest.commit}:${path}`);
  const actual = createHash('sha256').update(source).digest('hex');
  assert.equal(actual, expected, `Source hash mismatch: ${path}`);
  sources.set(path, source.toString('utf8'));
}
console.log(`PASS: ${sources.size} pinned upstream file hashes`);

// Read and execute only the reviewed Git blob, never the working-tree file.
const context = createContext({ subscribe() {}, publish() {} });
runInContext(sources.get('js/sims/PD.js'), context, { timeout: 1000 });
const { PD } = context;
const C = PD.COOPERATE;
const D = PD.CHEAT;
const plain = value => JSON.parse(JSON.stringify(value));
let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

function agent(strategy) {
  const Logic = context[`Logic_${strategy}`];
  return {
    logic: new Logic(), coins: 0, plays: 0, resets: 0, memories: [],
    play() { this.plays += 1; return this.logic.play(); },
    remember(own, other) {
      this.memories.push([own, other]);
      this.logic.remember(own, other);
    },
    addPayoff(value) { this.coins += value; },
    resetCoins() { this.coins = 0; },
    resetLogic() { this.logic = new Logic(); this.resets += 1; },
  };
}

function observedMoves(strategy, opponentMoves) {
  const player = agent(strategy);
  return opponentMoves.map(other => {
    const own = player.play();
    player.remember(own, other);
    return own;
  });
}

check('all four base payoffs', () => {
  assert.deepEqual(plain(PD.getPayoffs(C, C)), [2, 2]);
  assert.deepEqual(plain(PD.getPayoffs(C, D)), [-1, 3]);
  assert.deepEqual(plain(PD.getPayoffs(D, C)), [3, -1]);
  assert.deepEqual(plain(PD.getPayoffs(D, D)), [0, 0]);
});
check('always cooperate', () => {
  assert.deepEqual(observedMoves('all_c', [D, C, D, C]), [C, C, C, C]);
});
check('always defect', () => {
  assert.deepEqual(observedMoves('all_d', [C, D, C, D]), [D, D, D, D]);
});
check('tit for tat starts cooperative and follows last opponent move', () => {
  assert.deepEqual(observedMoves('tft', [D, C, D, C]), [C, D, C, D]);
});
check('grudger stays hostile after one observed defection', () => {
  assert.deepEqual(observedMoves('grudge', [C, D, C, C]), [C, C, D, D]);
});
check('both decisions precede either memory update', () => {
  const order = [];
  const make = name => ({
    play() { order.push(`${name}:play`); return C; },
    remember() { order.push(`${name}:remember`); },
    addPayoff() {},
  });
  PD.playOneGame(make('A'), make('B'));
  assert.deepEqual(order, ['A:play', 'B:play', 'A:remember', 'B:remember']);
});
check('three cooperative-versus-defecting rounds settle to -3 and 9', () => {
  const a = agent('all_c');
  const b = agent('all_d');
  const result = PD.playRepeatedGame(a, b, 3);
  assert.equal(result.totalA, -3);
  assert.equal(result.totalB, 9);
  assert.equal(result.payoffs.length, 3);
  assert.deepEqual([a.coins, b.coins], [-3, 9]);
});
check('repeated games reset strategy memory for a new pairing', () => {
  const a = agent('grudge');
  PD.playRepeatedGame(a, agent('all_d'), 2);
  assert.equal(a.play(), D);
  const result = PD.playRepeatedGame(a, agent('all_c'), 1);
  assert.deepEqual(plain(result.payoffs), [[2, 2]]);
  assert.equal(a.resets, 2);
});
check('three-agent round robin plays each pair twice without self-play', () => {
  const agents = [agent('all_c'), agent('all_c'), agent('all_c')];
  PD.playOneTournament(agents, 2);
  assert.deepEqual(agents.map(a => a.plays), [4, 4, 4]);
  assert.deepEqual(agents.map(a => a.resets), [2, 2, 2]);
  assert.deepEqual(agents.map(a => a.coins), [8, 8, 8]);
});
check('each tournament clears prior scores rather than accumulating wallets', () => {
  const agents = [agent('all_c'), agent('all_c')];
  agents.forEach(a => { a.coins = 100; });
  PD.playOneTournament(agents, 2);
  assert.deepEqual(agents.map(a => a.coins), [4, 4]);
  PD.playOneTournament(agents, 2);
  assert.deepEqual(agents.map(a => a.coins), [4, 4]);
});
check('noise flips actual actions before payoff and memory', () => {
  const a = agent('all_c');
  const b = agent('all_c');
  PD.NOISE = 1;
  try {
    assert.deepEqual(plain(PD.playOneGame(a, b)), [0, 0]);
    assert.deepEqual(a.memories, [[D, D]]);
    assert.deepEqual(b.memories, [[D, D]]);
  } finally {
    PD.NOISE = 0;
  }
});

console.log(`Verified ${passed} behavior groups at ${manifest.commit}.`);
console.log('Scope: pinned PD.js only; no browser, audio, evolution animation, or project game tests.');
