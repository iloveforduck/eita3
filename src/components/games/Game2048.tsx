import { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw, Undo2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import {
  addRandomTile,
  canMove2048,
  cloneBoard,
  createInitialBoard2048,
  moveBoard2048,
  type Board2048,
  type Direction2048,
} from '../../games/puzzle2048';
import { playPoint, playTap, playGameOver, playWin } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/eitaa';
import { LeaderboardAwardPill, useLeaderboardAward } from './LeaderboardAwardBadge';

const BEST_KEY = 'eitaaos_2048_best';

const TILE_STYLES: Record<number, string> = {
  0: 'bg-slate-200/70 dark:bg-slate-800/70 text-transparent',
  2: 'bg-gradient-to-br from-amber-50 to-amber-100 text-slate-800',
  4: 'bg-gradient-to-br from-amber-100 to-orange-200 text-slate-800',
  8: 'bg-gradient-to-br from-orange-400 to-orange-500 text-white',
  16: 'bg-gradient-to-br from-orange-500 to-rose-500 text-white',
  32: 'bg-gradient-to-br from-rose-500 to-rose-600 text-white',
  64: 'bg-gradient-to-br from-rose-600 to-red-700 text-white',
  128: 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950',
  256: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white',
  512: 'bg-gradient-to-br from-yellow-400 to-amber-500 text-slate-950',
  1024: 'bg-gradient-to-br from-emerald-400 to-teal-600 text-white',
  2048: 'bg-gradient-to-br from-indigo-500 to-violet-700 text-white',
};

export function Game2048() {
  const [board, setBoard] = useState<Board2048>(() => createInitialBoard2048());
  const [prevState, setPrevState] = useState<{ board: Board2048; score: number } | null>(null);
  const [score, setScore] = useState(0);
  const [gainPopup, setGainPopup] = useState<{ id: number; amount: number } | null>(null);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const [gameOver, setGameOver] = useState(false);
  const [showWinBanner, setShowWinBanner] = useState(false);
  const [wonOnce, setWonOnce] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [roundNum, setRoundNum] = useState(1);
  const award = useLeaderboardAward('puzzle2048', gameOver, score, wonOnce, roundNum);

  const performMove = useCallback(
    (dir: Direction2048) => {
      if (gameOver) return;
      const result = moveBoard2048(board, dir);
      if (!result.moved) return;

      setPrevState({ board: cloneBoard(board), score });
      const withNew = addRandomTile(result.board);
      const nextScore = score + result.scoreGain;
      setBoard(withNew);
      setScore(nextScore);

      if (result.scoreGain > 0) {
        playPoint();
        setGainPopup({ id: Date.now(), amount: result.scoreGain });
      } else {
        playTap();
      }
      triggerHaptic('light');

      if (nextScore > best) {
        setBest(nextScore);
        try {
          localStorage.setItem(BEST_KEY, String(nextScore));
        } catch {}
      }

      if (result.won && !wonOnce) {
        setWonOnce(true);
        setShowWinBanner(true);
        playWin();
      }
      if (!canMove2048(withNew)) {
        setGameOver(true);
        playGameOver();
      }
    },
    [best, board, gameOver, score, wonOnce]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Direction2048> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        performMove(dir);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [performMove]);

  const restart = () => {
    playTap();
    setBoard(createInitialBoard2048());
    setScore(0);
    setPrevState(null);
    setGameOver(false);
    setShowWinBanner(false);
    setWonOnce(false);
    setRoundNum((n) => n + 1);
  };

  const undo = () => {
    if (!prevState) return;
    playTap();
    setBoard(prevState.board);
    setScore(prevState.score);
    setPrevState(null);
    setGameOver(false);
  };

  return (
    <div className="min-h-full bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold font-mono-num">2048</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">کاشی‌های هم‌عدد را ترکیب کنید</p>
          </div>
          <div className="flex items-center gap-2 font-num relative">
            {gainPopup && (
              <span
                key={gainPopup.id}
                className="pointer-events-none absolute -top-5 left-20 text-xs font-extrabold text-amber-500 animate-float-score"
              >
                +{gainPopup.amount}
              </span>
            )}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-center min-w-[74px] shadow-sm">
              <div className="text-[10px] text-slate-500">امتیاز</div>
              <div data-testid="score-2048" className="text-base font-bold">
                {score}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-center min-w-[74px] shadow-sm">
              <div className="text-[10px] text-slate-500">رکورد</div>
              <div className="text-base font-bold">{best}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={undo}
            disabled={!prevState}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 transition-transform active:scale-95"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>بازگشت حرکت</span>
          </button>
          <button
            onClick={restart}
            className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-transform active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>شروع مجدد</span>
          </button>
        </div>

        <div
          dir="ltr"
          className="relative rounded-3xl bg-slate-300/80 dark:bg-slate-900 p-3 grid grid-cols-4 gap-3 touch-none select-none shadow-inner"
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStart.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!touchStart.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStart.current.x;
            const dy = t.clientY - touchStart.current.y;
            touchStart.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
            if (Math.abs(dx) > Math.abs(dy)) performMove(dx > 0 ? 'right' : 'left');
            else performMove(dy > 0 ? 'down' : 'up');
          }}
        >
          {board.map((row, r) =>
            row.map((val, c) => (
              <div
                key={`${r}-${c}-${val}`}
                className={`aspect-square rounded-2xl flex items-center justify-center font-extrabold font-mono-num transition-transform ${
                  val >= 1000 ? 'text-xl' : val >= 100 ? 'text-2xl' : 'text-3xl'
                } ${TILE_STYLES[val] || 'bg-slate-950 text-white'} ${val > 0 ? 'animate-tile-pop shadow-md ring-1 ring-white/25' : ''}`}
              >
                {val > 0 ? val : ''}
              </div>
            ))
          )}

          {showWinBanner && (
            <div className="absolute inset-0 rounded-3xl bg-indigo-950/85 flex flex-col items-center justify-center text-white gap-3 p-4">
              <div className="text-3xl font-extrabold text-amber-300">آفرین! ۲۰۴۸</div>
              <div className="text-sm text-indigo-100">می‌توانید تا ۴۰۹۶ ادامه دهید یا از نو شروع کنید.</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowWinBanner(false)}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm"
                >
                  ادامه بازی
                </button>
                <button
                  onClick={restart}
                  className="px-4 py-2.5 rounded-xl bg-white/15 text-white font-semibold text-sm"
                >
                  بازی جدید
                </button>
              </div>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 rounded-3xl bg-slate-950/82 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-3 p-4">
              <div className="text-2xl font-bold">پایان بازی</div>
              <div className="text-sm text-slate-300 font-num">امتیاز نهایی: {score}</div>
              <LeaderboardAwardPill award={award} />
              <button
                onClick={restart}
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors"
              >
                بازی دوباره
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto pt-1" dir="ltr">
          <div />
          <button onClick={() => performMove('up')} aria-label="حرکت به بالا" className="h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center active:scale-95">
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button onClick={() => performMove('left')} aria-label="حرکت به چپ" className="h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center active:scale-95">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button onClick={() => performMove('down')} aria-label="حرکت به پایین" className="h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center active:scale-95">
            <ArrowDown className="w-4 h-4" />
          </button>
          <button onClick={() => performMove('right')} aria-label="حرکت به راست" className="h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center active:scale-95">
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
