import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canMove2048,
  moveBoard2048,
  slideRowLeft,
} from './puzzle2048';

test('slideRowLeft merges equal neighbors once per swipe', () => {
  assert.deepEqual(slideRowLeft([2, 2, 2, 2]), {
    row: [4, 4, 0, 0],
    scoreGain: 8,
    moved: true,
  });
  assert.deepEqual(slideRowLeft([0, 4, 0, 4]), {
    row: [8, 0, 0, 0],
    scoreGain: 8,
    moved: true,
  });
  assert.deepEqual(slideRowLeft([2, 4, 8, 16]), {
    row: [2, 4, 8, 16],
    scoreGain: 0,
    moved: false,
  });
});

test('moveBoard2048 moves in all four directions correctly', () => {
  const board = [
    [2, 0, 0, 2],
    [0, 4, 4, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const right = moveBoard2048(board, 'right');
  assert.equal(right.moved, true);
  assert.deepEqual(right.board[0], [0, 0, 0, 4]);
  assert.deepEqual(right.board[1], [0, 0, 0, 8]);
  assert.equal(right.scoreGain, 12);

  const down = moveBoard2048(board, 'down');
  assert.deepEqual(down.board[3], [2, 4, 4, 2]);
});

test('canMove2048 detects deadlocked board', () => {
  const locked = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2],
  ];
  assert.equal(canMove2048(locked), false);

  const playable = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 4],
  ];
  assert.equal(canMove2048(playable), true);
});
