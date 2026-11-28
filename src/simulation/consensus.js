import { createRandom } from './random.js';

export const recorderTypes = ['honest', 'lazy', 'sleeve'];
export const recorders = 24;
export const selfishThreshold = 1 / 3;
export const brokerGrowth = [10, 30, 45, 55, 62];
export const ledgerDefaults = Object.freeze({ reward: 5, penalty: 4, small: 2, large: 5, realCost: false, cap: false });
const budgets = [5, 9, 13, 20];
const recorderSeed = 22542;
const forkSeed = 45278;

export function stoneRemainder(nonce) {
  return (31 * nonce ** 2 + 43 * nonce + 13) % 97;
}

export const isWinningStone = nonce => stoneRemainder(nonce) < 4;

export function recorderScores({ reward, penalty }, selfishShare) {
  return {
    honest: reward - 2.5,
    lazy: 0.7 * reward - 0.25 - 0.67 * penalty,
    sleeve: 0.72 * reward - 1.65 - 0.5 * penalty +
      (selfishShare >= selfishThreshold ? 0.5 * reward + 1 : 0.18 * reward * selfishShare),
  };
}

function composition(active, total) {
  const counts = { honest: 0, lazy: 0, sleeve: 0, out: total - active.length };
  for (const person of active) counts[person.type] += 1;
  return counts;
}

export function simulateRecorders(rules, initialSelfish = 4, seed = recorderSeed, length = 5) {
  const random = createRandom(seed);
  const opening = Array.from({ length: recorders }, (_, id) => ({
    id,
    budget: budgets[id % budgets.length],
    type: id < 16 - initialSelfish ? 'honest' : id < recorders - initialSelfish ? 'lazy' : 'sleeve',
  }));
  let active = opening.filter(person => person.budget >= 2 * rules.penalty);
  const snapshot = (quarter, scores) => ({
    quarter, scores, counts: composition(active, recorders),
    participants: active.length,
    concentration: active.length ? Math.min(4, active.length) / active.length : 0,
    merchantNet: active.length ? 44 - 6 * rules.reward : 0,
  });
  const openingScores = recorderScores(rules, active.filter(person => person.type === 'sleeve').length / (active.length || 1));
  const quarters = [snapshot(0, openingScores)];
  for (let quarter = 1; quarter <= length; quarter += 1) {
    const counts = quarters.at(-1).counts;
    const scores = recorderScores(rules, counts.sleeve / (active.length || 1));
    if (active.length > 1) {
      active = active.map((person, index) => {
        const draw = random.nextInt(active.length - 1);
        const peer = active[draw < index ? draw : draw + 1];
        return scores[peer.type] > scores[person.type] ? { ...person, type: peer.type } : person;
      });
    }
    quarters.push(snapshot(quarter, scores));
  }
  return quarters;
}

export function forkProbability(share, lead) {
  if (share >= 0.5) return 1;
  return (share / (1 - share)) ** (lead + 1);
}

export function consensusShare(rawPercent, rules, keepers) {
  if (!rules.realCost) return rawPercent / 100;
  const localRatio = keepers.counts.honest / (keepers.participants || 1);
  const brokerWork = rawPercent / (1 + rules.penalty / 4);
  const localWork = (100 - rawPercent) * (0.85 + 0.6 * localRatio) * (keepers.participants / recorders);
  return brokerWork / (brokerWork + localWork || 1);
}

export function preferredBranch(publicPages, candidate) {
  const valid = candidate[0]?.id === publicPages[0]?.id && candidate.every(page => page.valid);
  return valid && candidate.length > publicPages.length ? candidate : publicPages;
}

export function simulateFork({ share, rules, ticket }) {
  const chance = forkProbability(share, rules.large);
  const overtake = ticket < chance;
  const names = rules.cap ? Math.max(1, Math.ceil(share * 5)) : 1;
  const common = [{ id: 'base', content: '共同旧账', valid: true }];
  const publicPages = [...common, { id: 'pay', content: '铁柜收到大单款', valid: true }];
  const privatePages = [...common, { id: 'omit', content: '该笔付款未写入', valid: true }];
  for (let index = 1; index <= rules.large; index += 1) {
    publicPages.push({ id: `public-${index}`, content: '公开续页', valid: true });
  }
  const extraPages = overtake ? rules.large + 1 : Math.max(0, rules.large - 1);
  for (let index = 1; index <= extraPages; index += 1) {
    privatePages.push({ id: `private-${index}`, content: '私下续页', valid: true });
  }
  return {
    share, chance, success: preferredBranch(publicPages, privatePages) === privatePages,
    names, sharePerName: share / names,
    publicPages, privatePages, ticket,
  };
}

export function trialConsensus(rules, initialSelfish = 4) {
  const record = simulateRecorders(rules, initialSelfish);
  const random = createRandom(forkSeed);
  const rounds = brokerGrowth.map((raw, index) => {
    const keepers = record[index + 1];
    const share = consensusShare(raw, rules, keepers);
    return {
      quarter: index + 1, raw,
      ...simulateFork({ share, rules, ticket: random.nextInt(1_000_000) / 1_000_000 }),
    };
  });
  const last = record.at(-1);
  const smallCompleted = Math.max(0, 12 - Math.max(0, rules.small - 2) * 2);
  const checks = {
    security: rounds.slice(-3).every(round => !round.success),
    smallOrders: smallCompleted >= 10,
    activeSeats: last.participants >= 8,
    honestShare: last.counts.honest * 2 >= last.participants,
    merchantIncome: last.merchantNet > 0,
  };
  const stable = checks.activeSeats && checks.honestShare && checks.merchantIncome;
  return { rounds, record, smallCompleted, checks, stable, secure: checks.security, passed: Object.values(checks).every(Boolean) };
}
