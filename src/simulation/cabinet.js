import { resolvePayoffs, SHIP, STONE } from './trade.js';

export const cabinetRules = Object.freeze({ escrow: 1, timeout: 1, forfeiture: 3 });
export const cabinetOpeningWealth = 120;
const regularTrades = [8, 13, 9, 8, 8];
const delayQuarter = 2;
const orderQuarter = 4;
const waitingParcels = 11;
const bond = 3;
const largeOrder = 9;

export function sealCabinet(rules) {
  const escrow = Boolean(rules.escrow);
  return Object.freeze({
    escrow, timeout: escrow && Boolean(rules.timeout), forfeiture: escrow && Boolean(rules.forfeiture),
  });
}

export function cabinetFee(rules) {
  return Object.entries(cabinetRules)
    .reduce((total, [rule, cost]) => total + (rules[rule] ? cost : 0), 0);
}

export function settleCabinet(rules, first, second, large = false) {
  const fee = cabinetFee(rules);
  if (second === null) {
    const status = !rules.escrow ? 'no-trade' : rules.timeout ? 'returned' : 'held';
    return { status, payoffs: [0, 0], fee, bondsTaken: 0 };
  }

  const payoffs = resolvePayoffs(first, second);
  if (rules.escrow && (first === STONE || second === STONE)) {
    const firstBond = first === STONE && rules.forfeiture ? bond : 0;
    const secondBond = second === STONE && rules.forfeiture ? bond : 0;
    return {
      status: 'rejected', fee, payoffs: [secondBond - firstBond, firstBond - secondBond],
      bondsTaken: firstBond + secondBond,
    };
  }

  if (large && first !== second) {
    const gain = largeOrder - bond;
    return { status: 'lost', fee, payoffs: first === SHIP ? [-gain, gain] : [gain, -gain], bondsTaken: bond };
  }
  return { status: 'exchanged', fee, payoffs, bondsTaken: 0 };
}

export function runCabinet(draft) {
  const rules = sealCabinet(draft);
  const ordinary = settleCabinet(rules, SHIP, SHIP);
  const delay = settleCabinet(rules, SHIP, null);
  const order = settleCabinet(rules, SHIP, STONE, true);
  let wealth = cabinetOpeningWealth;
  let pending = 0;

  const quarters = regularTrades.map((trades, index) => {
    const quarter = index + 1;
    const late = quarter === delayQuarter ? waitingParcels : 0;
    const large = quarter === orderQuarter ? 1 : 0;
    const fees = trades * ordinary.fee + late * delay.fee + large * order.fee;
    const goodsGain = trades * (ordinary.payoffs[0] + ordinary.payoffs[1]);
    const net = goodsGain - fees;
    if (delay.status === 'held') pending += late;
    wealth += net;
    return {
      quarter, trades, fees, goodsGain, net, pending, wealth,
      returned: delay.status === 'returned' ? late : 0,
    };
  });

  const guardedDelay = delay.status !== 'held';
  const guardedOrder = order.status === 'rejected';
  const growth = quarters.filter(season => season.net > 0).length;
  const fees = quarters.reduce((sum, season) => sum + season.fees, 0);
  const verdict = !guardedDelay || !guardedOrder ? 'loose' : growth === quarters.length ? 'passed' : 'costly';
  return { rules, quarters, delay, order, guardedDelay, guardedOrder, growth, fees, verdict };
}
