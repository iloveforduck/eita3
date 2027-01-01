import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyScoreToState,
  calculateAwardPoints,
  computeTier,
  rankEntries,
  type LocalLeaderboardState,
} from './leaderboardStore.ts';

test('calculateAwardPoints awards meaningful points across online and offline games', () => {
  assert.ok(calculateAwardPoints('spy', 50, true) >= 120);
  assert.ok(calculateAwardPoints('spy', 20, false) >= 35);
  assert.ok(calculateAwardPoints('quiz', 600, true) > calculateAwardPoints('quiz', 200, false));
  assert.equal(calculateAwardPoints('xo', 0, true), 85);
  assert.equal(calculateAwardPoints('xo', 0, false), 20);
  assert.ok(calculateAwardPoints('puzzle2048', 2048) > calculateAwardPoints('puzzle2048', 128));
  assert.ok(calculateAwardPoints('tower', 20) === 120);
});

test('applyScoreToState accumulates totalPoints, plays, wins, and tracks best score', () => {
  const initial: LocalLeaderboardState = {
    playerId: 'u1',
    games: {},
    totalPoints: 0,
    updatedAt: 0,
  };
  const first = applyScoreToState(initial, 'puzzle2048', 500, { now: 1000 });
  assert.equal(first.isNewBest, true);
  assert.ok(first.awarded > 0);
  assert.equal(first.next.games.puzzle2048?.plays, 1);

  const second = applyScoreToState(first.next, 'xo', 1, { won: true, now: 2000 });
  assert.equal(second.awarded, 85);
  assert.equal(second.next.games.xo?.wins, 1);
  assert.equal(second.next.totalPoints, first.awarded + 85);

  const third = applyScoreToState(second.next, 'puzzle2048', 300, { now: 3000 });
  assert.equal(third.isNewBest, false);
  assert.equal(third.next.games.puzzle2048?.best, 500);
  assert.equal(third.next.games.puzzle2048?.plays, 2);
});

test('computeTier transitions through tiers and caps progress at 100%', () => {
  assert.equal(computeTier(0).id, 'bronze');
  assert.equal(computeTier(350).id, 'silver');
  assert.equal(computeTier(1200).id, 'gold');
  const legend = computeTier(12000);
  assert.equal(legend.id, 'legend');
  assert.equal(legend.progress, 100);
  assert.equal(legend.nextPoints, null);
});

test('rankEntries sorts by total or per-game points correctly', () => {
  const ranked = rankEntries(
    [
      {
        id: 'a',
        name: 'الف',
        platform: 'eitaa',
        avatarColor: '#000000',
        totalPoints: 400,
        games: { xo: { best: 1, points: 300, plays: 4, wins: 3 } },
        updatedAt: 1,
      },
      {
        id: 'b',
        name: 'ب',
        platform: 'telegram',
        avatarColor: '#111111',
        totalPoints: 700,
        games: { xo: { best: 1, points: 85, plays: 1, wins: 1 } },
        updatedAt: 2,
      },
    ],
    'all'
  );
  assert.equal(ranked[0].id, 'b');
  assert.equal(ranked[0].rank, 1);

  const byXo = rankEntries(ranked, 'xo');
  assert.equal(byXo[0].id, 'a');
  assert.equal(byXo[0].displayPoints, 300);
});
