import { SHIP, STONE } from '../simulation/trade.js';

export const STRATEGIES = Object.freeze({
  SHIP: 'always-ship',
  STONE: 'always-stone',
  RECIPROCATE: 'reciprocate',
  GRUDGE: 'grudge',
});

export function decideMove(strategy, visibleMoves) {
  switch (strategy) {
    case STRATEGIES.SHIP: return SHIP;
    case STRATEGIES.STONE: return STONE;
    case STRATEGIES.RECIPROCATE: return visibleMoves.at(-1) ?? SHIP;
    case STRATEGIES.GRUDGE: return visibleMoves.includes(STONE) ? STONE : SHIP;
    default: throw new RangeError('Unknown merchant strategy.');
  }
}
