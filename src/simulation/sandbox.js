import { decideMove, STRATEGIES } from '../strategies/decide.js';
import { sealCabinet, settleCabinet } from './cabinet.js';
import { consensusShare, ledgerDefaults, simulateFork, simulateRecorders } from './consensus.js';
import { createRandom, shuffled } from './random.js';
import { resolvePayoffs, SHIP, STONE } from './trade.js';

const aliasStrategy = 'alias';
export const sandboxTypes = [...Object.values(STRATEGIES), aliasStrategy];
const openingPopulation = 20;
const honestNewcomers = [
  [4, STRATEGIES.SHIP], [8, STRATEGIES.RECIPROCATE],
];
const capture = 0.65;
const drawScale = 1_000_000;
export const scenarios = {
  free: { title: '自由集市', counts: [5, 4, 5, 4, 2], quarters: 6, broker: 24, delays: 1 },
  cheats: { title: '骗子占一半', counts: [4, 10, 3, 1, 2], quarters: 6, broker: 15, delays: 1 },
  broker: { title: '大庄家逼近半数', counts: [8, 3, 5, 3, 1], quarters: 6, broker: 47, delays: 1 },
  goods: { title: '锁住的包裹', counts: [8, 3, 5, 2, 2], quarters: 6, broker: 15, delays: 4 },
};

export function sandboxSettings(scenario = 'free') {
  const preset = scenarios[scenario];
  return {
    scenario, counts: [...preset.counts], quarters: preset.quarters, seed: 45278,
    ledger: 'seal', deposit: 0, cabinet: sealCabinet({}),
    consensus: { ...ledgerDefaults, reward: 2, penalty: 0 },
  };
}

const countsFor = merchants => sandboxTypes.map(type => merchants.filter(merchant => merchant.strategy === type).length);
const wealthFor = merchants => merchants.reduce((total, person) => total + person.wallet + person.bond, 0);
const play = (merchant, opponent, ledger) => decideMove(
  merchant.strategy === aliasStrategy ? STRATEGIES.STONE : merchant.strategy,
  ledger.get(opponent.badge) ?? [],
);

function makeMerchant(id, strategy, cash, deposit = 0) {
  return { id, badge: String(id), strategy, wallet: cash - deposit, bond: deposit, shipped: 0, alias: false };
}

function charge(merchants, fees) {
  for (let coin = 0; coin < fees; coin += 1) merchants[coin % merchants.length].wallet -= 1;
}

function reopenAccounts(merchants, book, deposit, quarter) {
  let opened = 0;
  const expectedPenalty = capture * deposit;
  for (const merchant of merchants) {
    if (merchant.strategy !== aliasStrategy || merchant.bond || merchant.wallet < deposit ||
        expectedPenalty >= resolvePayoffs(STONE, SHIP)[0] || !book.get(merchant.badge)?.includes(STONE)) continue;
    merchant.badge = `${merchant.id}-${quarter}`;
    merchant.wallet -= deposit;
    merchant.bond = deposit;
    merchant.shipped = 0;
    merchant.alias = true;
    opened += 1;
  }
  return opened;
}

function recordMove(merchant, opponent, move, random) {
  if (move === SHIP && ++merchant.shipped === 2) {
    merchant.wallet += merchant.bond;
    merchant.bond = 0;
  }
  const checks = random.nextInt(100) < capture * 100;
  if (move === STONE && (merchant.alias || merchant.bond > 0)) {
    const compensation = checks ? merchant.bond : 0;
    opponent.wallet += compensation;
    if (merchant.alias || checks) {
      merchant.wallet += merchant.bond - compensation;
      merchant.bond = 0;
    }
    merchant.alias = false;
    return compensation;
  }
  return 0;
}

export function runSandbox(settings) {
  const { ledger, deposit, seed, consensus, scenario } = settings;
  if (!Object.hasOwn(scenarios, scenario) ||
      settings.counts.length !== sandboxTypes.length ||
      settings.counts.some(count => !Number.isInteger(count) || count < 0) ||
      settings.counts.reduce((sum, count) => sum + count, 0) !== openingPopulation ||
      !Number.isInteger(settings.quarters) || settings.quarters < 4 || settings.quarters > 10) {
    throw new RangeError('Invalid sandbox composition or length.');
  }
  const preset = scenarios[scenario];
  const cabinet = sealCabinet(settings.cabinet);
  const random = createRandom(seed);
  const checks = createRandom((seed ^ 0x231761b) >>> 0);
  const forkDraw = createRandom((seed ^ 0x456ab) >>> 0);
  const keepers = simulateRecorders(consensus, 4, seed, settings.quarters);
  const book = new Map();
  const merchants = sandboxTypes.flatMap((type, index) =>
    Array.from({ length: settings.counts[index] }, () => type))
    .map((type, id) => makeMerchant(id, type, 10));
  const opening = { quarter: 0, wealth: wealthFor(merchants), counts: countsFor(merchants), events: [], frozen: 0 };
  const history = [opening];
  let frozen = 0;
  let capitalInflow = 0;

  for (let quarter = 1; quarter <= settings.quarters; quarter += 1) {
    const previous = history.at(-1);
    const events = [];
    const newcomers = quarter === 3 || quarter === 6 ? honestNewcomers.filter(([cash]) => cash >= deposit) : [];
    if (newcomers.length) {
      const added = newcomers.map(([cash, type], index) => makeMerchant(merchants.length + index, type, cash, deposit));
      merchants.push(...added);
      capitalInflow += newcomers.reduce((sum, [cash]) => sum + cash, 0);
      events.push({ type: 'newcomers', count: added.length });
    }
    const aliases = reopenAccounts(merchants, book, deposit, quarter);
    if (aliases) events.push({ type: 'aliases', count: aliases });
    if (ledger === 'ink' && quarter % 2 === 0) {
      const defacer = merchants.find(person => book.get(person.badge)?.includes(STONE));
      if (defacer) {
        const marks = book.get(defacer.badge);
        marks[marks.lastIndexOf(STONE)] = SHIP;
        events.push({ type: 'ink' });
      }
    }

    const before = new Map(merchants.map(person => [person.id, person.wallet + person.bond]));
    let completed = 0;
    let fee = 0;
    let attempts = 0;
    let mutual = 0;
    let losses = 0;
    let refunded = 0;
    let compensation = 0;
    let abandoned = 0;
    const delays = quarter === 2 || quarter === 5 ? preset.delays : 0;
    const waitingLimit = ledger === 'seal' ? Math.max(0, consensus.small - 3) : 0;

    for (let round = 0; round < 2; round += 1) {
      const paired = shuffled(merchants, random);
      for (let slot = 0; slot + 1 < paired.length; slot += 2) {
        const [first, second] = paired.slice(slot, slot + 2);
        const firstMove = play(first, second, book);
        const secondMove = play(second, first, book);
        attempts += 1;
        if (round === 0 && abandoned < waitingLimit && firstMove === SHIP && secondMove === SHIP) {
          abandoned += 1;
          continue;
        }
        const late = round === 1 && slot < 2 * delays && firstMove === SHIP;
        const result = settleCabinet(cabinet, firstMove, late ? null : secondMove);
        if (late) {
          if (result.status === 'held') frozen += 1;
          if (result.status === 'returned') refunded += 1;
          first.wallet -= result.fee;
        } else {
          completed += Number(result.status === 'exchanged');
          if (firstMove === SHIP && secondMove === SHIP) mutual += 1;
          if (!cabinet.escrow && firstMove !== secondMove) losses += 1;
          first.wallet += result.payoffs[0] - Math.floor(result.fee / 2);
          second.wallet += result.payoffs[1] - Math.ceil(result.fee / 2);
          compensation += recordMove(first, second, firstMove, checks);
          compensation += recordMove(second, first, secondMove, checks);
          for (const [person, move] of [[first, firstMove], [second, secondMove]]) {
            if (!book.has(person.badge)) book.set(person.badge, []);
            book.get(person.badge).push(move);
          }
        }
        fee += result.fee;
      }
    }

    const keepersNow = keepers[quarter];
    const bookkeeping = ledger === 'seal' ? Math.ceil(completed / 6) * consensus.reward : Number(completed > 0);
    charge(merchants, bookkeeping);
    let fork = null;
    if (ledger === 'seal' && quarter % 2 === 0) {
      const raw = Math.min(78, preset.broker + (quarter - 1) * 3);
      const share = consensusShare(raw, consensus, keepersNow);
      fork = simulateFork({ share, rules: consensus, ticket: forkDraw.nextInt(drawScale) / drawScale });
      if (fork.success) charge(merchants, 6);
      events.push({ type: fork.success ? 'rewrite' : 'defended', share, chance: fork.chance });
    }
    if (frozen > previous.frozen) events.push({ type: 'held', count: frozen - previous.frozen });
    if (refunded) events.push({ type: 'refund', count: refunded });
    if (abandoned) events.push({ type: 'wait', count: abandoned });
    if (losses) events.push({ type: 'losses', count: losses });
    if (compensation) events.push({ type: 'compensation', count: compensation });
    if (ledger === 'seal' && keepersNow.counts.sleeve * 3 >= keepersNow.participants && keepersNow.participants > 0) {
      events.push({ type: 'sleeve' });
    }

    const strategies = merchants.map(person => person.strategy);
    const net = merchants.map(person => person.wallet + person.bond - before.get(person.id));
    for (const [index, person] of merchants.entries()) {
      const draw = random.nextInt(merchants.length - 1);
      const peer = draw >= index ? draw + 1 : draw;
      if (net[peer] > net[index]) person.strategy = strategies[peer];
    }

    const previousInflow = previous.capitalInflow ?? 0;
    const wealth = wealthFor(merchants);
    const gain = wealth - previous.wealth - (capitalInflow - previousInflow);
    if (mutual / attempts >= 0.6 && gain > 0) events.push({ type: 'plenty' });
    if (mutual / attempts <= 0.2 && gain <= 0) events.push({ type: 'quiet' });
    history.push({
      quarter, wealth, counts: countsFor(merchants), events, gain, capitalInflow, frozen, refunded,
      mutualRate: mutual / attempts, completed, fee, bookkeeping, fork, abandoned,
    });
  }

  const final = history.at(-1);
  const operatingGain = final.wealth - opening.wealth - capitalInflow;
  const recent = history.slice(-2).reduce((sum, quarter) => sum + quarter.mutualRate, 0) / 2;
  const attacks = history.filter(quarter => quarter.fork);
  const challenges = {
    free: null,
    cheats: operatingGain >= 18 && recent >= 0.3,
    broker: attacks.length === 3 && attacks.every(({ fork }) => !fork.success) && operatingGain > 0,
    goods: history.some(quarter => quarter.refunded > 0) && final.frozen === 0 && operatingGain > 0,
  };
  const endingChecks = {
    tradeCollapsed: recent < 0.15,
    wealthCollapsed: operatingGain <= -opening.wealth / 2,
    tradeActive: recent >= 0.45,
    profitable: operatingGain > 0,
    noFrozenGoods: final.frozen === 0,
  };
  const { tradeCollapsed, wealthCollapsed, tradeActive, profitable, noFrozenGoods } = endingChecks;
  const ending = tradeCollapsed || wealthCollapsed ? 'collapse' :
    tradeActive && profitable && noFrozenGoods ? 'prosper' : 'quiet';
  return { history, ending, endingChecks, operatingGain, passed: challenges[scenario], recent };
}
