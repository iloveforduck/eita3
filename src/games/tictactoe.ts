export type Mark = 'X' | 'O' | null;
export type BoardXO = Mark[];

const WIN_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export interface WinnerXO {
  winner: 'X' | 'O' | 'draw' | null;
  line: number[] | null;
}

export function checkWinnerXO(board: BoardXO): WinnerXO {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}

function minimax(board: BoardXO, isMaximizing: boolean, botMark: 'X' | 'O', humanMark: 'X' | 'O', depth: number): number {
  const result = checkWinnerXO(board);
  if (result.winner === botMark) return 10 - depth;
  if (result.winner === humanMark) return depth - 10;
  if (result.winner === 'draw') return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = botMark;
        best = Math.max(best, minimax(board, false, botMark, humanMark, depth + 1));
        board[i] = null;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = humanMark;
        best = Math.min(best, minimax(board, true, botMark, humanMark, depth + 1));
        board[i] = null;
      }
    }
    return best;
  }
}

export function getBestMoveXO(board: BoardXO, botMark: 'X' | 'O' = 'O'): number {
  const humanMark: 'X' | 'O' = botMark === 'O' ? 'X' : 'O';
  const copy = [...board];
  let bestScore = -Infinity;
  let bestMove = -1;

  for (let i = 0; i < 9; i++) {
    if (copy[i] === null) {
      copy[i] = botMark;
      const score = minimax(copy, false, botMark, humanMark, 0);
      copy[i] = null;
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }
  return bestMove;
}
