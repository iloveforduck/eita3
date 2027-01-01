import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { playBounce, playGameOver, playPoint, playPowerUp, playWin } from '../../utils/soundFx';
import { LeaderboardAwardPill, useLeaderboardAward } from './LeaderboardAwardBadge';

type Phase = 'title' | 'playing' | 'victory' | 'gameover';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
}

const BEST_KEY = 'eitaaos_breakout_best';

export function GameBreakout() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<Phase>('title');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const stRef = useRef({
    phase: 'title' as Phase,
    level: 1,
    paddleX: 192,
    paddleW: 98,
    paddleRecoil: 0,
    balls: [{ x: 240, y: 310, vx: 190, vy: -245, r: 7, trail: [] as Array<{ x: number; y: number }> }],
    bricks: [] as Brick[],
    score: 0,
    lives: 3,
    left: false,
    right: false,
    slowTimer: 0,
    hitstop: 0,
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    popups: [] as Array<{ x: number; y: number; text: string; life: number; color: string }>,
    powerUps: [] as Array<{ x: number; y: number; kind: 'wide' | 'multi' | 'life' | 'slow' }>,
    shake: 0,
  });

  const makeBricks = (lv: number) => {
    const colors = ['#f43f5e', '#f59e0b', '#10b981', '#0ea5e9', '#6366f1'];
    const list: Brick[] = [];
    const cols = 8;
    const rows = lv === 1 ? 5 : 6;
    const bw = 52;
    const bh = 18;
    const gap = 6;
    const offsetX = 12;
    const offsetY = 40;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Distinct handcrafted silhouettes per level
        if (lv === 2 && (r + c) % 2 === 1 && r > 0 && r < rows - 1) continue;
        if (lv === 3 && (c === 3 || c === 4) && r === 2) continue;
        const maxHp = lv >= 2 && r < 2 ? 3 : r < 2 ? 2 : 1;
        list.push({
          x: offsetX + c * (bw + gap),
          y: offsetY + r * (bh + gap),
          w: bw,
          h: bh,
          hp: maxHp,
          maxHp,
          color: colors[r % colors.length],
        });
      }
    }
    return list;
  };

  const startGame = (lv = 1, keepScore = false) => {
    const prevScore = keepScore ? stRef.current.score : 0;
    const prevLives = keepScore ? stRef.current.lives : 3;
    stRef.current = {
      phase: 'playing',
      level: lv,
      paddleX: 192,
      paddleW: 98,
      paddleRecoil: 0,
      balls: [{ x: 240, y: 310, vx: 185 + lv * 14, vy: -(250 + lv * 12), r: 7, trail: [] }],
      bricks: makeBricks(lv),
      score: prevScore,
      lives: prevLives,
      left: false,
      right: false,
      slowTimer: 0,
      hitstop: 0,
      particles: [],
      popups: [],
      powerUps: [],
      shake: 0,
    };
    setLevel(lv);
    setScore(prevScore);
    setLives(prevLives);
    setPhase('playing');
  };

  useEffect(() => {
    stRef.current.phase = phase;
  }, [phase]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = true;
      if ((e.key === 'Enter' || e.key === ' ') && stRef.current.phase !== 'playing') {
        e.preventDefault();
        startGame(1, false);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (stRef.current.bricks.length === 0 && stRef.current.phase === 'title') {
      stRef.current.bricks = makeBricks(1);
    }

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const rawDt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      const W = canvas.width;
      const H = canvas.height;

      if (st.hitstop > 0) {
        st.hitstop -= rawDt;
      } else if (st.phase === 'playing') {
        const dt = rawDt * (st.slowTimer > 0 ? 0.65 : 1);
        st.slowTimer = Math.max(0, st.slowTimer - rawDt);
        st.paddleRecoil = Math.max(0, st.paddleRecoil - rawDt * 24);

        if (st.left) st.paddleX -= 390 * rawDt;
        if (st.right) st.paddleX += 390 * rawDt;
        st.paddleX = Math.max(8, Math.min(W - st.paddleW - 8, st.paddleX));

        for (let bIdx = st.balls.length - 1; bIdx >= 0; bIdx--) {
          const b = st.balls[bIdx];
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 8) b.trail.shift();

          b.x += b.vx * dt;
          b.y += b.vy * dt;

          if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); playBounce(); }
          if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx); playBounce(); }
          if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); playBounce(); }

          const py = H - 28;
          if (b.vy > 0 && b.y + b.r >= py && b.y - b.r <= py + 14 && b.x >= st.paddleX && b.x <= st.paddleX + st.paddleW) {
            const hit = (b.x - (st.paddleX + st.paddleW / 2)) / (st.paddleW / 2);
            b.vx = hit * 285;
            b.vy = -Math.max(230, Math.abs(b.vy));
            b.y = py - b.r;
            st.paddleRecoil = 5;
            playBounce();
          }

          for (let i = st.bricks.length - 1; i >= 0; i--) {
            const br = st.bricks[i];
            if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
              b.vy = -b.vy;
              br.hp -= 1;
              st.shake = 0.28;
              if (br.hp <= 0) {
                const gain = br.maxHp * 20;
                st.score += gain;
                if (br.maxHp >= 2) st.hitstop = 0.032;
                setScore(st.score);
                playPoint();
                st.popups.push({
                  x: br.x + br.w / 2,
                  y: br.y + br.h / 2,
                  text: `+${gain}`,
                  life: 0.65,
                  color: br.color,
                });
                setBest((prev) => {
                  if (st.score > prev) {
                    try { localStorage.setItem(BEST_KEY, String(st.score)); } catch {}
                    return st.score;
                  }
                  return prev;
                });
                for (let k = 0; k < 12; k++) {
                  st.particles.push({
                    x: br.x + br.w / 2,
                    y: br.y + br.h / 2,
                    vx: (Math.random() - 0.5) * 210,
                    vy: (Math.random() - 0.5) * 210,
                    life: 0.45,
                    color: br.color,
                  });
                }
                if (Math.random() < 0.2) {
                  const kinds: Array<'wide' | 'multi' | 'life' | 'slow'> = ['wide', 'multi', 'life', 'slow'];
                  st.powerUps.push({
                    x: br.x + br.w / 2,
                    y: br.y + br.h / 2,
                    kind: kinds[Math.floor(Math.random() * kinds.length)],
                  });
                }
                st.bricks.splice(i, 1);
              } else {
                playBounce();
              }
              break;
            }
          }

          if (b.y > H + 20) st.balls.splice(bIdx, 1);
        }

        if (st.balls.length === 0) {
          st.lives -= 1;
          setLives(st.lives);
          st.shake = 0.6;
          if (st.lives <= 0) {
            st.phase = 'gameover';
            setPhase('gameover');
            playGameOver();
          } else {
            st.balls = [{ x: st.paddleX + st.paddleW / 2, y: H - 46, vx: 170, vy: -248, r: 7, trail: [] }];
          }
        }

        if (st.bricks.length === 0 && st.phase === 'playing') {
          playWin();
          if (st.level < 3) {
            startGame(st.level + 1, true);
          } else {
            st.phase = 'victory';
            setPhase('victory');
          }
        }

        for (let i = st.powerUps.length - 1; i >= 0; i--) {
          const p = st.powerUps[i];
          p.y += 125 * rawDt;
          const py = H - 28;
          if (p.y >= py - 10 && p.y <= py + 16 && p.x >= st.paddleX && p.x <= st.paddleX + st.paddleW) {
            playPowerUp();
            if (p.kind === 'wide') st.paddleW = Math.min(156, st.paddleW + 26);
            if (p.kind === 'life') { st.lives += 1; setLives(st.lives); }
            if (p.kind === 'slow') st.slowTimer = 6;
            if (p.kind === 'multi' && st.balls.length < 4) {
              st.balls.push({ x: st.paddleX + st.paddleW / 2, y: py - 14, vx: -180, vy: -250, r: 7, trail: [] });
            }
            st.powerUps.splice(i, 1);
          } else if (p.y > H + 20) {
            st.powerUps.splice(i, 1);
          }
        }
      }

      st.shake = Math.max(0, st.shake - rawDt * 1.8);
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const pt = st.particles[i];
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        pt.life -= rawDt;
        if (pt.life <= 0) st.particles.splice(i, 1);
      }
      for (let i = st.popups.length - 1; i >= 0; i--) {
        const pop = st.popups[i];
        pop.y -= 32 * rawDt;
        pop.life -= rawDt;
        if (pop.life <= 0) st.popups.splice(i, 1);
      }

      // Render arena
      ctx.save();
      if (st.shake > 0) {
        ctx.translate((Math.random() - 0.5) * 7 * st.shake, (Math.random() - 0.5) * 7 * st.shake);
      }
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Beveled bricks
      for (const br of st.bricks) {
        ctx.fillStyle = br.color;
        ctx.globalAlpha = br.hp === 1 ? 0.78 : 1;
        ctx.beginPath();
        ctx.roundRect(br.x, br.y, br.w, br.h, 5);
        ctx.fill();
        // Top highlight bevel
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(br.x + 3, br.y + 2, br.w - 6, 3.5);
        if (br.hp >= 2) {
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(br.x + 1, br.y + 1, br.w - 2, br.h - 2);
        }
      }
      ctx.globalAlpha = 1;

      // Labeled power-ups
      ctx.font = 'bold 10px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const p of st.powerUps) {
        const bgCol = p.kind === 'life' ? '#f43f5e' : p.kind === 'wide' ? '#38bdf8' : p.kind === 'slow' ? '#a78bfa' : '#fbbf24';
        const lbl = p.kind === 'life' ? '+' : p.kind === 'wide' ? 'W' : p.kind === 'slow' ? 'S' : 'M';
        ctx.fillStyle = bgCol;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillText(lbl, p.x, p.y + 0.5);
      }

      // Metallic paddle with recoil
      const py = H - 28 + st.paddleRecoil;
      const pGrad = ctx.createLinearGradient(0, py, 0, py + 12);
      pGrad.addColorStop(0, '#f8fafc');
      pGrad.addColorStop(1, '#94a3b8');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.roundRect(st.paddleX, py, st.paddleW, 12, 6);
      ctx.fill();

      // Ball trail & glossy ball
      for (const b of st.balls) {
        b.trail.forEach((tr, idx) => {
          ctx.globalAlpha = ((idx + 1) / b.trail.length) * 0.28;
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, b.r * ((idx + 2) / (b.trail.length + 2)), 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles
      for (const pt of st.particles) {
        ctx.globalAlpha = Math.max(0, pt.life * 2.2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4.5, 4.5);
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      ctx.font = 'bold 12px Plus Jakarta Sans, sans-serif';
      for (const pop of st.popups) {
        ctx.globalAlpha = Math.max(0, pop.life * 1.5);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handlePointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    stRef.current.paddleX = Math.max(8, Math.min(canvas.width - stRef.current.paddleW - 8, x - stRef.current.paddleW / 2));
  };

  return (
    <div className="min-h-full bg-slate-950 text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-4">
        <div className="flex items-center justify-between font-num text-xs sm:text-sm">
          <div>
            <h2 className="text-xl font-bold">آجرشکن</h2>
            <p className="text-xs text-slate-400">مرحله {level} از ۳ · W پهن · M چندتوپ · S آهسته</p>
          </div>
          <div className="flex items-center gap-3">
            <span>امتیاز: <strong className="text-amber-300">{score}</strong></span>
            <span>جان: <strong className="text-rose-400">{lives}</strong></span>
            <span className="text-slate-400">رکورد: {best}</span>
          </div>
        </div>

        <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-slate-900 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={480}
            height={380}
            onMouseMove={(e) => handlePointer(e.clientX)}
            onTouchMove={(e) => handlePointer(e.touches[0].clientX)}
            className="w-full block touch-none"
          />
          {phase === 'title' && (
            <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="text-3xl font-extrabold text-amber-300">آجرشکن کلاسیک</div>
              <p className="text-sm text-slate-300">۳ مرحله متنوع با آجرهای زرهی، ضربه‌گیر متالیک و آیتم‌های ویژه.</p>
              <button onClick={() => startGame(1, false)} className="px-7 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-transform active:scale-95">
                شروع بازی
              </button>
            </div>
          )}
          {(phase === 'gameover' || phase === 'victory') && (
            <div className="absolute inset-0 bg-slate-950/84 flex flex-col items-center justify-center gap-3 p-4">
              <div className={`text-2xl font-bold ${phase === 'victory' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {phase === 'victory' ? 'قهرمان ۳ مرحله شدید!' : 'پایان بازی'}
              </div>
              <div className="text-sm font-num">امتیاز: {score} · رکورد: {best}</div>
              <BreakoutAward score={score} won={phase === 'victory'} />
              <button onClick={() => startGame(1, false)} className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" />
                <span>شروع دوباره</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BreakoutAward({ score, won }: { score: number; won: boolean }) {
  const award = useLeaderboardAward('breakout', true, score, won, `${won}:${score}`);
  return <LeaderboardAwardPill award={award} />;
}
