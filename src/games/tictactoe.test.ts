import test from 'node:test';
import assert from 'node:assert/strict';
import { checkWinnerXO, getBestMoveXO } from './tictactoe';

test('checkWinnerXO detects row, diagonal, and draw', () => {
  assert.deepEqual(checkWinnerXO(['X', 'X', 'X', null, 'O', null, 'O', null, null]), {
    winner: 'X',
    line: [0, 1, 2],
  });
  assert.equal(
    checkWinnerXO(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']).winner,
    'draw'
  );
  assert.equal(checkWinnerXO(['X', null, null, null, null, null, null, null, null]).winner, null);
});

test('getBestMoveXO blocks immediate player victory and takes winning move', () => {
  // O must block X at index 2
  const blockBoard = ['X', 'X', null, null, 'O', null, null, null, null] as const;
  assert.equal(getBestMoveXO([...blockBoard], 'O'), 2);

  // O must win immediately at index 8
  const winBoard = ['X', 'X', null, 'X', 'O', null, 'O', null, 'O'] as const;
  assert.equal(checkWinnerXO([...winBoard]).winner, null);
  const winMove = getBestMoveXO(['O', 'O', null, 'X', 'X', null, null, null, null], 'O');
  assert.equal(winMove, 2);
});
