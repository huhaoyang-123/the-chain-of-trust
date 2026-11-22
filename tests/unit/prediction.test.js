import assert from 'node:assert/strict';
import test from 'node:test';
import { SEASONS } from '../../src/content/level-one.js';
import { STRATEGIES } from '../../src/strategies/decide.js';
import { predictionFeedback } from '../../src/ui/observatory.js';

test('predicts the strategy with the most merchants, including tied leaders', () => {
  const counts = {
    [STRATEGIES.SHIP]: 1,
    [STRATEGIES.STONE]: 5,
    [STRATEGIES.RECIPROCATE]: 5,
    [STRATEGIES.GRUDGE]: 1,
  };
  const final = { quarter: SEASONS, counts };
  const correct = predictionFeedback(final, STRATEGIES.RECIPROCATE);
  assert.equal(correct.heading, '猜中了');
  assert.match(correct.copy, /「始终发石头」、「以牙还牙」各有 5 人，并列第一/);

  const incorrect = predictionFeedback(final, STRATEGIES.GRUDGE);
  assert.equal(incorrect.heading, '这次没猜中');
  assert.match(incorrect.copy, /「记仇者」在第六季末有 1 人/);

  const waiting = predictionFeedback({ quarter: SEASONS - 1, counts }, STRATEGIES.SHIP);
  assert.equal(waiting.heading, '你的预测');
  assert.doesNotMatch(waiting.copy, /始终发石头|以牙还牙|并列/);
});
