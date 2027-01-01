import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ChevronsDown,
  Repeat2,
} from 'lucide-react';
import { triggerHaptic } from '../../utils/eitaa';
import { playBounce, playGameOver, playPoint, playPowerUp, playTap } from '../../utils/soundFx';
import { LeaderboardAwardPill, useLeaderboardAward } from './LeaderboardAwardBadge';

const BEST_KEY = 'eitaaos_tetris_best';
const COLS = 10;
const ROWS = 20;

type PieceKey = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

const SHAPES: Record<PieceKey, number[][][]> = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
};

const PIECE_COLORS: Record<PieceKey, { fill: string; edge: string; glow: string }> = {
  I: { fill: '#22d3ee', edge: '#a5f3fc', glow: 'rgba(34,211,238,0.45)' },
  O: { fill: '#facc15', edge: '#fef08a', glow: 'rgba(250,204,21,0.45)' },
  T: { fill: '#a855f7', edge: '#e9d5ff', glow: 'rgba(168,85,247,0.45)' },
  S: { fill: '#34d399', edge: '#a7f3d0', glow: 'rgba(52,211,153,0.45)' },
  Z: { fill: '#fb7185', edge: '#fecdd3', glow: 'rgba(251,113,133,0.45)' },
  J: { fill: '#60a5fa', edge: '#bfdbfe', glow: 'rgba(96,165,250,0.45)' },
  L: { fill: '#fb923c', edge: '#fed7aa', glow: 'rgba(251,146,60,0.45)' },
};

const ALL_KEYS: PieceKey[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

function shuffledBag(): PieceKey[] {
  const arr = [...ALL_KEYS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function MiniPiece({ piece }: { piece: PieceKey | null }) {
  if (!piece) {
    return <div className="w-12 h-10 flex items-center justify-center text-[10px] text-slate-600">—</div>;
  }
  const cells = SHAPES[piece][0];
  const color = PIECE_COLORS[piece];
  return (
    <svg viewBox="0 0 4 4" className="w-12 h-10">
      {cells.map(([x, y], i) => (
        <rect
          key={i}
          x={x + 0.08}
          y={y + 0.58}
          width="0.84"
          height="0.84"
          rx="0.2"
          fill={color.fill}
          stroke={color.edge}
          strokeWidth="0.06"
        />
      ))}
    </svg>
  );
}

export function GameTetris() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'title' | 'playing' | 'paused' | 'gameover'>('title');
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [holdPiece, setHoldPiece] = useState<PieceKey | null>(null);
  const [nextQueue, setNextQueue] = useState<PieceKey[]>([]);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const stRef = useRef({
    phase: 'title' as 'title' | 'playing' | 'paused' | 'gameover',
    board: Array.from({ length: ROWS }, () => Array<PieceKey | null>(COLS).fill(null)),
    bag: [] as PieceKey[],
    active: null as { key: PieceKey; rot: number; x: number; y: number } | null,
    hold: null as PieceKey | null,
    canHold: true,
    dropTimer: 0,
    score: 0,
    lines: 0,
    level: 1,
    flashRows: [] as number[],
    flashTimer: 0,
    bump: 0,
    popupText: '' as string,
    popupTimer: 0,
  });

  const pullNext = (): PieceKey => {
    const st = stRef.current;
    while (st.bag.length < 5) {
      st.bag.push(...shuffledBag());
    }
    const key = st.bag.shift()!;
    setNextQueue(st.bag.slice(0, 3));
    return key;
  };

  const collides = (key: PieceKey, rot: number, px: number, py: number) => {
    const board = stRef.current.board;
    for (const [cx, cy] of SHAPES[key][rot]) {
      const x = px + cx;
      const y = py + cy;
      if (x < 0 || x >= COLS || y >= ROWS) return true;
      if (y >= 0 && board[y][x] !== null) return true;
    }
    return false;
  };

  const getGhostY = () => {
    const a = stRef.current.active;
    if (!a) return 0;
    let gy = a.y;
    while (!collides(a.key, a.rot, a.x, gy + 1)) gy++;
    return gy;
  };

  const spawn = (forced?: PieceKey) => {
    const st = stRef.current;
    const key = forced ?? pullNext();
    const x = 3;
    const y = -1;
    st.active = { key, rot: 0, x, y };
    st.canHold = true;
    if (collides(key, 0, x, y + 1)) {
      st.phase = 'gameover';
      setPhase('gameover');
      playGameOver();
      triggerHaptic('warning');
    }
  };

  const addScore = (pts: number) => {
    const st = stRef.current;
    st.score += pts;
    setScore(st.score);
    setBest((prev) => {
      if (st.score > prev) {
        try {
          localStorage.setItem(BEST_KEY, String(st.score));
        } catch {}
        return st.score;
      }
      return prev;
    });
  };

  const lockActive = () => {
    const st = stRef.current;
    const a = st.active;
    if (!a) return;
    for (const [cx, cy] of SHAPES[a.key][a.rot]) {
      const x = a.x + cx;
      const y = a.y + cy;
      if (y < 0) {
        st.phase = 'gameover';
        setPhase('gameover');
        playGameOver();
        return;
      }
      st.board[y][x] = a.key;
    }

    const full: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      if (st.board[r].every((c) => c !== null)) full.push(r);
    }

    if (full.length > 0) {
      st.flashRows = full;
      st.flashTimer = 0.22;
      const table = [0, 100, 300, 500, 800];
      const gain = (table[full.length] || 800) * st.level;
      addScore(gain);
      st.lines += full.length;
      const nextLv = 1 + Math.floor(st.lines / 10);
      st.level = nextLv;
      setLines(st.lines);
      setLevel(nextLv);
      st.popupText = full.length === 4 ? `TETRIS! +${gain}` : `+${gain}`;
      st.popupTimer = 0.9;
      if (full.length >= 3) playPowerUp();
      else playPoint();
      triggerHaptic('medium');
      st.active = null;
    } else {
      playBounce();
      spawn();
    }
  };

  const move = (dx: number) => {
    const st = stRef.current;
    if (st.phase !== 'playing' || !st.active) return;
    if (!collides(st.active.key, st.active.rot, st.active.x + dx, st.active.y)) {
      st.active.x += dx;
      playTap();
    }
  };

  const rotatePiece = () => {
    const st = stRef.current;
    if (st.phase !== 'playing' || !st.active) return;
    const nextRot = (st.active.rot + 1) % 4;
    const kicks = [0, -1, 1, -2, 2];
    for (const k of kicks) {
      if (!collides(st.active.key, nextRot, st.active.x + k, st.active.y)) {
        st.active.rot = nextRot;
        st.active.x += k;
        playTap();
        triggerHaptic('light');
        return;
      }
    }
  };

  const softDrop = () => {
    const st = stRef.current;
    if (st.phase !== 'playing' || !st.active) return;
    if (!collides(st.active.key, st.active.rot, st.active.x, st.active.y + 1)) {
      st.active.y += 1;
      addScore(1);
    } else {
      lockActive();
    }
    st.dropTimer = 0;
  };

  const hardDrop = () => {
    const st = stRef.current;
    if (st.phase !== 'playing' || !st.active) return;
    let dist = 0;
    while (!collides(st.active.key, st.active.rot, st.active.x, st.active.y + 1)) {
      st.active.y += 1;
      dist++;
    }
    addScore(dist * 2);
    st.bump = 6;
    triggerHaptic('medium');
    lockActive();
    st.dropTimer = 0;
  };

  const holdCurrent = () => {
    const st = stRef.current;
    if (st.phase !== 'playing' || !st.active || !st.canHold) return;
    const cur = st.active.key;
    const prevHold = st.hold;
    st.hold = cur;
    setHoldPiece(cur);
    st.canHold = false;
    if (prevHold) {
      st.active = { key: prevHold, rot: 0, x: 3, y: -1 };
    } else {
      spawn();
    }
    st.canHold = false;
    playTap();
  };

  const startGame = () => {
    const st = stRef.current;
    st.phase = 'playing';
    st.board = Array.from({ length: ROWS }, () => Array<PieceKey | null>(COLS).fill(null));
    st.bag = [...shuffledBag(), ...shuffledBag()];
    st.hold = null;
    st.canHold = true;
    st.score = 0;
    st.lines = 0;
    st.level = 1;
    st.flashRows = [];
    st.flashTimer = 0;
    st.dropTimer = 0;
    st.bump = 0;
    st.popupTimer = 0;
    setHoldPiece(null);
    setScore(0);
    setLines(0);
    setLevel(1);
    setPhase('playing');
    spawn();
  };

  const togglePause = () => {
    const st = stRef.current;
    if (st.phase === 'playing') {
      st.phase = 'paused';
      setPhase('paused');
    } else if (st.phase === 'paused') {
      st.phase = 'playing';
      setPhase('playing');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stRef.current.phase !== 'playing') {
        if ((e.key === 'Enter' || e.key === ' ') && stRef.current.phase !== 'paused') {
          e.preventDefault();
          startGame();
        } else if (e.key === 'p' || e.key === 'P') {
          togglePause();
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); rotatePiece(); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); softDrop(); }
      else if (e.key === ' ') { e.preventDefault(); hardDrop(); }
      else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') { e.preventDefault(); holdCurrent(); }
      else if (e.key === 'p' || e.key === 'P') { togglePause(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cell = 24;
    let raf = 0;
    let last = performance.now();

    const drawBlock = (x: number, y: number, key: PieceKey, alpha = 1) => {
      if (y < 0) return;
      const c = PIECE_COLORS[key];
      ctx.globalAlpha = alpha;
      const px = x * cell;
      const py = y * cell;
      ctx.fillStyle = c.fill;
      ctx.beginPath();
      ctx.roundRect(px + 1.5, py + 1.5, cell - 3, cell - 3, 5);
      ctx.fill();

      // Glossy top specular edge
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.roundRect(px + 3, py + 3, cell - 6, 5, 2.5);
      ctx.fill();

      ctx.strokeStyle = c.edge;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.roundRect(px + 1.5, py + 1.5, cell - 3, cell - 3, 5);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stRef.current;

      st.bump = Math.max(0, st.bump - dt * 28);
      if (st.popupTimer > 0) st.popupTimer = Math.max(0, st.popupTimer - dt);

      if (st.phase === 'playing') {
        if (st.flashTimer > 0) {
          st.flashTimer -= dt;
          if (st.flashTimer <= 0) {
            const kept = st.board.filter((_, idx) => !st.flashRows.includes(idx));
            while (kept.length < ROWS) kept.unshift(Array<PieceKey | null>(COLS).fill(null));
            st.board = kept;
            st.flashRows = [];
            spawn();
          }
        } else {
          const interval = Math.max(0.08, 0.72 - (st.level - 1) * 0.065);
          st.dropTimer += dt;
          if (st.dropTimer >= interval) {
            st.dropTimer = 0;
            if (st.active && !collides(st.active.key, st.active.rot, st.active.x, st.active.y + 1)) {
              st.active.y += 1;
            } else if (st.active) {
              lockActive();
            }
          }
        }
      }

      // Render Board
      ctx.save();
      ctx.translate(0, st.bump);
      ctx.fillStyle = '#070c18';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cell, 0);
        ctx.lineTo(c * cell, ROWS * cell);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * cell);
        ctx.lineTo(COLS * cell, r * cell);
        ctx.stroke();
      }

      // Locked cells
      for (let r = 0; r < ROWS; r++) {
        if (st.flashRows.includes(r)) {
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fillRect(0, r * cell, COLS * cell, cell);
          continue;
        }
        for (let c = 0; c < COLS; c++) {
          const k = st.board[r][c];
          if (k) drawBlock(c, r, k);
        }
      }

      // Ghost & Active piece
      if (st.active) {
        const gy = getGhostY();
        for (const [cx, cy] of SHAPES[st.active.key][st.active.rot]) {
          const py = gy + cy;
          if (py >= 0) {
            ctx.strokeStyle = PIECE_COLORS[st.active.key].edge;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 1.5;
            ctx.strokeRect((st.active.x + cx) * cell + 2, py * cell + 2, cell - 4, cell - 4);
            ctx.globalAlpha = 1;
          }
        }
        for (const [cx, cy] of SHAPES[st.active.key][st.active.rot]) {
          drawBlock(st.active.x + cx, st.active.y + cy, st.active.key);
        }
      }

      if (st.popupTimer > 0 && st.popupText) {
        ctx.globalAlpha = Math.min(1, st.popupTimer * 2);
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(st.popupText, canvas.width / 2, canvas.height / 2 - (1 - st.popupTimer) * 28);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="min-h-full bg-slate-950 text-white p-3 sm:p-5 flex flex-col items-center justify-center gap-3.5">
      <div className="w-full max-w-[420px] flex items-center justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
            <span>تتریس پرو</span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-400/30">
              Web Games
            </span>
          </h2>
          <p className="text-[11px] text-slate-400">با پیش‌نمایش سایه، ذخیره قطعه و سقوط فوری</p>
        </div>
        {(phase === 'playing' || phase === 'paused') && (
          <button
            onClick={togglePause}
            aria-label="توقف یا ادامه"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
          >
            {phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Main Board + Side HUD */}
      <div className="flex items-start justify-center gap-3" dir="ltr">
        {/* Left: Hold & Score */}
        <div className="w-20 sm:w-24 space-y-2.5 shrink-0">
          <button
            onClick={holdCurrent}
            className="w-full rounded-2xl bg-white/5 border border-white/10 p-2 flex flex-col items-center hover:bg-white/10 transition-colors"
          >
            <span className="text-[10px] text-slate-400 mb-1">ذخیره (C)</span>
            <MiniPiece piece={holdPiece} />
          </button>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5 text-center font-num">
            <div className="text-[10px] text-slate-400">امتیاز</div>
            <div className="text-sm font-bold">{score}</div>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5 text-center font-num">
            <div className="text-[10px] text-slate-400">سطح</div>
            <div className="text-sm font-bold text-cyan-300">{level}</div>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5 text-center font-num">
            <div className="text-[10px] text-slate-400">خطوط</div>
            <div className="text-sm font-bold text-emerald-300">{lines}</div>
          </div>
        </div>

        {/* Center Canvas */}
        <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={COLS * 24}
            height={ROWS * 24}
            className="w-[216px] sm:w-[240px] h-auto block"
          />
          {phase === 'title' && (
            <div dir="rtl" className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center gap-3.5">
              <div className="text-2xl font-black bg-gradient-to-r from-cyan-300 via-purple-300 to-amber-200 bg-clip-text text-transparent">
                TETRIS PRO
              </div>
              <div className="text-[11px] text-slate-300 space-y-1 leading-relaxed">
                <div>چپ/راست: حرکت · بالا: چرخش</div>
                <div className="flex items-center justify-center gap-2 text-[10px]">
                  <span className="inline-flex items-center gap-1">
                    <kbd dir="ltr" className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 font-mono">Space</kbd>
                    <span>سقوط</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd dir="ltr" className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 font-mono">C</kbd>
                    <span>ذخیره</span>
                  </span>
                </div>
              </div>
              <button
                onClick={startGame}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-cyan-500 text-white font-bold text-sm shadow-lg inline-flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>شروع</span>
              </button>
            </div>
          )}
          {phase === 'paused' && (
            <div dir="rtl" className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
              <div className="font-bold">توقف</div>
              <button onClick={togglePause} className="px-5 py-2 rounded-xl bg-purple-500 font-bold text-sm">
                ادامه
              </button>
            </div>
          )}
          {phase === 'gameover' && (
            <div dir="rtl" className="absolute inset-0 bg-slate-950/84 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-4 text-center">
              <div className="text-xl font-black text-rose-400">پایان بازی</div>
              <div className="font-num text-sm">
                امتیاز: <b>{score}</b> · رکورد: <b className="text-amber-300">{best}</b>
              </div>
              <TetrisAward score={score} />
              <button
                onClick={startGame}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-cyan-500 font-bold text-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>شروع مجدد</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Next queue + Best */}
        <div className="w-20 sm:w-24 space-y-2.5 shrink-0">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2 flex flex-col items-center gap-1 min-h-[146px]">
            <span className="text-[10px] text-slate-400">بعدی</span>
            {nextQueue.length > 0 ? (
              nextQueue.slice(0, 3).map((p, i) => <MiniPiece key={i} piece={p} />)
            ) : (
              <>
                <MiniPiece piece={null} />
                <MiniPiece piece={null} />
                <MiniPiece piece={null} />
              </>
            )}
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5 text-center font-num">
            <div className="text-[10px] text-slate-400">رکورد</div>
            <div className="text-sm font-bold text-amber-300">{best}</div>
          </div>
        </div>
      </div>

      {/* Touch Controls */}
      <div className="w-full max-w-[380px] grid grid-cols-5 gap-2" dir="ltr">
        <button onClick={() => move(-1)} aria-label="چپ" className="h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button onClick={rotatePiece} aria-label="چرخش" className="h-11 rounded-xl bg-purple-500/25 border border-purple-400/30 hover:bg-purple-500/35 flex items-center justify-center">
          <RotateCw className="w-5 h-5" />
        </button>
        <button onClick={softDrop} aria-label="پایین" className="h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center">
          <ArrowDown className="w-5 h-5" />
        </button>
        <button onClick={hardDrop} aria-label="سقوط فوری" className="h-11 rounded-xl bg-cyan-500/25 border border-cyan-400/30 hover:bg-cyan-500/35 flex items-center justify-center">
          <ChevronsDown className="w-5 h-5" />
        </button>
        <button onClick={() => move(1)} aria-label="راست" className="h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      <button
        onClick={holdCurrent}
        className="sm:hidden text-[11px] text-slate-300 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10"
      >
        <Repeat2 className="w-3.5 h-3.5" />
        <span>ذخیره قطعه فعلی</span>
      </button>
    </div>
  );
}

function TetrisAward({ score }: { score: number }) {
  const award = useLeaderboardAward('tetris', true, score, false, score);
  return <LeaderboardAwardPill award={award} />;
}
