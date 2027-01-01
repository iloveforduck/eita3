export type Board2048 = number[][];
export type Direction2048 = 'up' | 'down' | 'left' | 'right';

export interface MoveResult2048 {
  board: Board2048;
  scoreGain: number;
  moved: boolean;
  won: boolean;
}

export function createEmptyBoard(size = 4): Board2048 {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

export function cloneBoard(board: Board2048): Board2048 {
  return board.map((row) => [...row]);
}

export function getEmptyCells(board: Board2048): Array<{ r: number; c: number }> {
  const empty: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) empty.push({ r, c });
    }
  }
  return empty;
}

export function addRandomTile(board: Board2048, randomFn: () => number = Math.random): Board2048 {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return cloneBoard(board);
  const next = cloneBoard(board);
  const pick = empty[Math.floor(randomFn() * empty.length)];
  next[pick.r][pick.c] = randomFn() < 0.9 ? 2 : 4;
  return next;
}

export function createInitialBoard2048(randomFn: () => number = Math.random): Board2048 {
  return addRandomTile(addRandomTile(createEmptyBoard(4), randomFn), randomFn);
}

export function slideRowLeft(row: number[]): { row: number[]; scoreGain: number; moved: boolean } {
  const filtered = row.filter((v) => v !== 0);
  const result: number[] = [];
  let scoreGain = 0;

  let i = 0;
  while (i < filtered.length) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const merged = filtered[i] * 2;
      result.push(merged);
      scoreGain += merged;
      i += 2;
    } else {
      result.push(filtered[i]);
      i += 1;
    }
  }

  while (result.length < row.length) {
    result.push(0);
  }

  const moved = result.some((v, idx) => v !== row[idx]);
  return { row: result, scoreGain, moved };
}

function rotateClockwise(board: Board2048): Board2048 {
  const n = board.length;
  const next = createEmptyBoard(n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      next[c][n - 1 - r] = board[r][c];
    }
  }
  return next;
}

export function moveBoard2048(board: Board2048, dir: Direction2048): MoveResult2048 {
  let working = cloneBoard(board);
  // Rotate so desired direction becomes LEFT
  const rotations: Record<Direction2048, number> = {
    left: 0,
    down: 1,
    right: 2,
    up: 3,
  };
  const k = rotations[dir];
  for (let i = 0; i < k; i++) {
    working = rotateClockwise(working);
  }

  let totalGain = 0;
  let moved = false;
  const nextRows = working.map((r) => {
    const res = slideRowLeft(r);
    totalGain += res.scoreGain;
    if (res.moved) moved = true;
    return res.row;
  });

  working = nextRows;
  // Rotate back
  const restore = (4 - k) % 4;
  for (let i = 0; i < restore; i++) {
    working = rotateClockwise(working);
  }

  const won = working.some((row) => row.some((v) => v >= 2048));
  return { board: working, scoreGain: totalGain, moved, won };
}

export function canMove2048(board: Board2048): boolean {
  const n = board.length;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const val = board[r][c];
      if (val === 0) return true;
      if (c + 1 < n && board[r][c + 1] === val) return true;
      if (r + 1 < n && board[r + 1][c] === val) return true;
    }
  }
  return false;
}
