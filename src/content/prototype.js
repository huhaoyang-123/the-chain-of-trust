import { STRATEGIES } from '../strategies/decide.js';

export const PLAYER_ID = 'player';
export const ZHOU_ID = 'zhou';

export const demoMerchants = [
  { id: PLAYER_ID, wallet: 10 },
  { id: ZHOU_ID, strategy: STRATEGIES.SHIP, wallet: 10 },
];

export const classroomMarket = {
  seed: 20261121,
  merchants: Object.values(STRATEGIES).flatMap(strategy =>
    Array.from({ length: 3 }, (_, index) => ({ id: `${strategy}-${index + 1}`, strategy })),
  ),
};

export const levelOneMarket = {
  seed: 20261131,
  merchants: Object.values(STRATEGIES).flatMap(strategy =>
    Array.from({ length: 5 }, (_, index) => ({ id: `${strategy}-${index + 1}`, strategy })),
  ),
};
