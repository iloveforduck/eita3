import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIcebreakers, computeMatchCompatibility } from './datingMatch.ts';

test('computeMatchCompatibility boosts score for same city, goal, age proximity, and shared interests', () => {
  const me = {
    age: 26,
    province: 'تهران',
    city: 'تهران',
    goal: 'friendship',
    interests: ['موسیقی', 'کافه‌گردی', 'سفر'],
  };
  const closeMatch = {
    age: 25,
    province: 'تهران',
    city: 'تهران',
    goal: 'friendship',
    interests: ['موسیقی', 'سفر', 'کتاب'],
    status: 'searching',
  };
  const distant = {
    age: 48,
    province: 'یزد',
    city: 'یزد',
    goal: 'business',
    interests: ['ورزش'],
  };

  const c1 = computeMatchCompatibility(me, closeMatch);
  const c2 = computeMatchCompatibility(me, distant);
  assert.ok(c1.score >= 88);
  assert.equal(c1.label, 'تطابق عالی');
  assert.deepEqual(c1.sharedInterests, ['موسیقی', 'سفر']);
  assert.equal(c1.sameCity, true);
  assert.ok(c1.score > c2.score);
  assert.ok(c2.score >= 38);
});

test('buildIcebreakers incorporates shared interests and same city when available', () => {
  const tips = buildIcebreakers(
    'سارا',
    {
      score: 92,
      label: 'تطابق عالی',
      sharedInterests: ['سینما'],
      sameCity: true,
      sameProvince: true,
      sameGoal: true,
    },
    'شیراز'
  );
  assert.ok(tips.length >= 3);
  assert.ok(tips.some((t) => t.includes('سینما')));
  assert.ok(tips.some((t) => t.includes('شیراز')));
});
