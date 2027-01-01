import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignSpyRoles,
  generateRoomCode,
  resolveSpyGuess,
  resolveVoteOutcome,
  tallyVotes,
} from './spyLogic';

test('generateRoomCode creates uppercase alphanumeric code of expected length', () => {
  const code = generateRoomCode(4);
  assert.equal(code.length, 4);
  assert.match(code, /^[A-Z2-9]{4}$/);
});

test('assignSpyRoles assigns exact spy count and valid roles to citizens', () => {
  const players = [
    { id: 'p1', name: 'علی' },
    { id: 'p2', name: 'سارا' },
    { id: 'p3', name: 'رضا' },
    { id: 'p4', name: 'مریم' },
  ];
  const location = { id: 'cafe', name: 'کافه کتاب', roles: ['باریستا', 'نویسنده', 'دانشجو', 'صندوق‌دار'] };
  const assigned = assignSpyRoles(players, 1, location, () => 0.42);
  assert.equal(assigned.length, 4);
  const spies = assigned.filter((a) => a.isSpy);
  const citizens = assigned.filter((a) => !a.isSpy);
  assert.equal(spies.length, 1);
  assert.equal(citizens.length, 3);
  assert.equal(spies[0].locationName, null);
  for (const c of citizens) {
    assert.equal(c.locationName, 'کافه کتاب');
    assert.ok(location.roles.includes(c.role));
  }
});

test('assignSpyRoles clamps spy count below total players', () => {
  const players = [
    { id: 'p1', name: 'الف' },
    { id: 'p2', name: 'ب' },
  ];
  const location = { id: 'metro', name: 'ایستگاه مترو', roles: ['راننده', 'مسافر'] };
  const assigned = assignSpyRoles(players, 5, location);
  assert.equal(assigned.filter((a) => a.isSpy).length, 1);
});

test('tallyVotes detects clear majority and ties', () => {
  const majority = tallyVotes({ p1: 'p3', p2: 'p3', p3: 'p1', p4: 'skip' });
  assert.equal(majority.isTie, false);
  assert.equal(majority.accusedId, 'p3');

  const tie = tallyVotes({ p1: 'p2', p2: 'p1', p3: 'p2', p4: 'p1' });
  assert.equal(tie.isTie, true);
  assert.equal(tie.accusedId, null);
});

test('resolveVoteOutcome and resolveSpyGuess decide winners accurately', () => {
  assert.deepEqual(resolveVoteOutcome('p2', ['p2']), { winner: 'citizens', reason: 'spy_caught' });
  assert.deepEqual(resolveVoteOutcome('p1', ['p2']), { winner: 'spy', reason: 'wrong_accusal' });
  assert.deepEqual(resolveVoteOutcome(null, ['p2']), { winner: 'spy', reason: 'no_consensus' });
  assert.equal(resolveSpyGuess('cafe', 'cafe'), 'spy');
  assert.equal(resolveSpyGuess('bank', 'cafe'), 'citizens');
});
