import { createRandom } from './random.js';
import { resolvePayoffs, SHIP, STONE } from './trade.js';

export const newcomerBudgets = [2, 3, 4, 4, 5, 6, 7, 7];
export const identitySeasons = 4;
export const maxDeposit = 10;
const seed = 20261122;
const newWallet = cash => ({ cash, locked: 0 });

export function settleNewcomer(playerMove, otherMove, cash) {
  if (playerMove === 'decline') return { declined: true, cash, playerDelta: 0, otherDelta: 0 };
  const [playerDelta, otherDelta] = resolvePayoffs(playerMove, otherMove);
  return { declined: false, cash: cash + playerDelta, playerMove, otherMove, playerDelta, otherDelta };
}

export function runIdentityMarket({ deposit = 0, capture = 100, trust = true } = {}) {
  if (![deposit, capture].every(Number.isInteger) || deposit < 0 || deposit > maxDeposit || capture < 0 || capture > 100) {
    throw new RangeError('Deposit and capture must fall within the market limits.');
  }

  const regulars = Array.from({ length: 20 }, () => newWallet(10));
  const impostors = Array.from({ length: 10 }, () => newWallet(10));
  const waves = Array.from({ length: identitySeasons }, () => newcomerBudgets.map(newWallet));
  const wallets = [...regulars, ...impostors, ...waves.flat()];
  const wealth = () => wallets.reduce((sum, person) => sum + person.cash + person.locked, 0);
  const openingCapital = wealth();
  const gross = resolvePayoffs(STONE, SHIP)[0];
  const expectedProfit = gross - capture * deposit / 100;
  const random = createRandom(seed);
  const seasons = [];
  const ledger = [];
  let netIncome = 0;

  function exchange(buyer, seller, buyerMove, sellerMove) {
    const [buyerDelta, sellerDelta] = resolvePayoffs(buyerMove, sellerMove);
    buyer.cash += buyerDelta;
    seller.cash += sellerDelta;
    netIncome += buyerDelta + sellerDelta;
  }

  function open(person, id, type, season) {
    person.cash -= deposit;
    person.locked = deposit;
    ledger.push({ id, type, season, stage: 'open', cash: person.cash, amount: deposit });
  }

  function close(person, id, type, season, victim) {
    const amount = person.locked;
    person.locked = 0;
    (victim ?? person).cash += amount;
    ledger.push({ id, type, season, stage: victim ? 'forfeit' : 'refund', cash: person.cash, amount });
  }

  for (const [index, newcomers] of waves.entries()) {
    const quarter = index + 1;
    let admitted = 0;
    let attempts = 0;
    let captured = 0;
    let compensated = 0;
    const before = netIncome;
    const previousLedger = ledger.length;
    for (const [pair, impostor] of impostors.entries()) {
      const victim = regulars[pair * 2];
      const neighbor = regulars[pair * 2 + 1];
      const check = random.nextInt(100);
      if (trust && expectedProfit >= 0 && impostor.cash >= deposit) {
        const name = `改名者 ${quarter}-${pair + 1}`;
        open(impostor, name, 'impostor', quarter);
        exchange(impostor, victim, STONE, SHIP);
        attempts += 1;
        if (check < capture) {
          captured += 1;
          compensated += deposit;
          close(impostor, name, 'impostor', quarter, victim);
        } else {
          close(impostor, name, 'impostor', quarter);
        }
      } else {
        exchange(victim, neighbor, SHIP, SHIP);
        exchange(victim, neighbor, SHIP, SHIP);
      }
    }

    for (const [slot, newcomer] of newcomers.entries()) {
      const name = `新人 ${quarter}-${slot + 1}`;
      if (!trust || newcomer.cash < deposit) {
        ledger.push({ id: name, type: 'honest', season: quarter, stage: 'denied', cash: newcomer.cash, amount: deposit });
        continue;
      }
      open(newcomer, name, 'honest', quarter);
      exchange(newcomer, regulars[slot * 2], SHIP, SHIP);
      exchange(newcomer, regulars[slot * 2 + 1], SHIP, SHIP);
      close(newcomer, name, 'honest', quarter);
      admitted += 1;
    }

    seasons.push({
      quarter, admitted, blocked: newcomerBudgets.length - admitted, attempts, captured, compensated,
      netIncome: netIncome - before, totalWealth: wealth(), ledger: ledger.slice(previousLedger),
    });
  }

  return { openingCapital, totalWealth: wealth(), expectedProfit, seasons, ledger, netIncome };
}

export function depositSweep(capture) {
  return Array.from({ length: maxDeposit + 1 }, (_, deposit) => runIdentityMarket({ deposit, capture }));
}

export function depositPosition(deposit, results) {
  const best = Math.max(...results.map(result => result.totalWealth));
  if (results[deposit].totalWealth === best) return 'best';
  return deposit < results.findIndex(result => result.totalWealth === best) ? 'low' : 'high';
}
