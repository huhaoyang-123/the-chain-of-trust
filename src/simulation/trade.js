export const SHIP = 'ship';
export const STONE = 'stone';

const PAYOFFS = {
  [SHIP]: { [SHIP]: [2, 2], [STONE]: [-1, 3] },
  [STONE]: { [SHIP]: [3, -1], [STONE]: [0, 0] },
};

export function resolvePayoffs(first, second) {
  if (![SHIP, STONE].includes(first) || ![SHIP, STONE].includes(second)) {
    throw new RangeError('Both traders must choose ship or stone.');
  }
  return [...PAYOFFS[first][second]];
}
