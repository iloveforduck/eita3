import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import { triggerHaptic } from '../../utils/eitaa';
import { playGameOver, playPoint, playPowerUp, playTap } from '../../utils/soundFx';
import { LeaderboardAwardPill, useLeaderboardAward } from './LeaderboardAwardBadge';

const BEST_KEY = 'eitaaos_hextris_best';
const SIDES = 6;
const MAX_STACK = 9;
const COLORS = ['#38bdf8', '#fb7185', '#facc15', '#34d399']; // sky, rose, amber, emerald

interface FallingBlock {
  side: number; // world side 0..5
  dist: number; // distance from center
  color: string;
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface RingWave {
  r: number;
  alpha: number;
  color: string;
}

export function GameHextris() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'title' | 'playing' | 'paused' | 'gameover'>('title');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const stRef = useRef({
    phase: 'title' as 'title' | 'playing' | 'paused' | 'gameover',
    rotation: 0, // integer steps 0..5
    targetAngle: 0,
    currentAngle: 0,
    lanes: [
      [COLORS[0], COLORS[0], COLORS[2]],
      [COLORS[1], COLORS[3]],
      [COLORS[2], COLORS[2]],
      [COLORS[3], COLORS[0], COLORS[1]],
      [COLORS[1], COLORS[1]],
      [COLORS[0], COLORS[3]],
    ] as string[][],
    falling: [] as FallingBlock[],
    particles: [] as Particle[],
    popups: [] as FloatingText[],
    waves: [] as RingWave[],
    score: 0,
    combo: 1,
    comboTimer: 0,
    spawnTimer: 0.6,
    elapsed: 0,
    fastDrop: false,
    shake: 0,
  });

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

  const rotate = (dir: -1 | 1) => {
    const st = stRef.current;
    if (st.phase !== 'playing') return;
    st.rotation = (st.rotation + dir + SIDES) % SIDES;
    st.targetAngle += dir * (Math.PI / 3);
    playTap();
    triggerHaptic('light');
  };

  const resetGame = () => {
    const st = stRef.current;
    st.phase = 'playing';
    st.rotation = 0;
    st.targetAngle = 0;
    st.currentAngle = 0;
    st.lanes = Array.from({ length: SIDES }, () => []);
    st.falling = [];
    st.particles = [];
    st.popups = [];
    st.waves = [];
    st.score = 0;
    st.combo = 1;
    st.comboTimer = 0;
    st.spawnTimer = 0.55;
    st.elapsed = 0;
    st.fastDrop = false;
    st.shake = 0;
    // Seed 3 starter blocks for immediate readability
    st.lanes[0].push(COLORS[0]);
    st.lanes[2].push(COLORS[1]);
    st.lanes[4].push(COLORS[2]);
    setScore(0);
    setCombo(1);
    setPhase('playing');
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

  // Keyboard bindings
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        rotate(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        rotate(1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        stRef.current.fastDrop = true;
      } else if (e.key === 'p' || e.key === 'P') {
        togglePause();
      } else if ((e.key === 'Enter' || e.key === ' ') && stRef.current.phase !== 'playing' && stRef.current.phase !== 'paused') {
        e.preventDefault();
        resetGame();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        stRef.current.fastDrop = false;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Main render & simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const hexRadius = 52;
    const blockH = 14;
    const spawnDist = 215;

    const sideCenterPos = (worldSide: number, dist: number, cx: number, cy: number) => {
      const ang = -Math.PI / 2 + worldSide * (Math.PI / 3);
      return { x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist };
    };

    const resolveMatches = (cx: number, cy: number) => {
      const st = stRef.current;
      const visited = new Set<string>();
      const toRemove = new Set<string>();

      for (let lane = 0; lane < SIDES; lane++) {
        for (let idx = 0; idx < st.lanes[lane].length; idx++) {
          const key = `${lane}:${idx}`;
          if (visited.has(key)) continue;
          const color = st.lanes[lane][idx];
          const stack: Array<[number, number]> = [[lane, idx]];
          const group: Array<[number, number]> = [];
          visited.add(key);

          while (stack.length > 0) {
            const [cl, ci] = stack.pop()!;
            group.push([cl, ci]);
            const neighbors: Array<[number, number]> = [
              [cl, ci - 1],
              [cl, ci + 1],
              [(cl + 1) % SIDES, ci],
              [(cl + SIDES - 1) % SIDES, ci],
            ];
            for (const [nl, ni] of neighbors) {
              if (ni < 0 || ni >= st.lanes[nl].length) continue;
              const nkey = `${nl}:${ni}`;
              if (!visited.has(nkey) && st.lanes[nl][ni] === color) {
                visited.add(nkey);
                stack.push([nl, ni]);
              }
            }
          }

          if (group.length >= 3) {
            for (const [gl, gi] of group) toRemove.add(`${gl}:${gi}`);
          }
        }
      }

      if (toRemove.size === 0) return false;

      let burstX = 0;
      let burstY = 0;
      let burstColor = COLORS[0];
      let removedCount = 0;

      for (let lane = 0; lane < SIDES; lane++) {
        const worldSide = (lane + st.rotation) % SIDES;
        const nextLane: string[] = [];
        st.lanes[lane].forEach((c, idx) => {
          if (toRemove.has(`${lane}:${idx}`)) {
            const dist = hexRadius + idx * (blockH + 2) + blockH / 2;
            const pos = sideCenterPos(worldSide, dist, cx, cy);
            burstX += pos.x;
            burstY += pos.y;
            burstColor = c;
            removedCount++;
            for (let p = 0; p < 7; p++) {
              const a = Math.random() * Math.PI * 2;
              const sp = 55 + Math.random() * 145;
              st.particles.push({
                x: pos.x,
                y: pos.y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                color: c,
                life: 0.5 + Math.random() * 0.25,
                size: 2.5 + Math.random() * 3,
              });
            }
          } else {
            nextLane.push(c);
          }
        });
        st.lanes[lane] = nextLane;
      }

      if (removedCount > 0) {
        st.combo = st.comboTimer > 0 ? Math.min(8, st.combo + 1) : 1;
        st.comboTimer = 4.2;
        setCombo(st.combo);
        const gain = removedCount * 15 * st.combo;
        addScore(gain);
        st.shake = 0.35 + st.combo * 0.05;
        st.waves.push({ r: hexRadius + 6, alpha: 0.85, color: burstColor });
        st.popups.push({
          x: burstX / removedCount,
          y: burstY / removedCount,
          text: st.combo > 1 ? `+${gain}  ×${st.combo}` : `+${gain}`,
          color: burstColor,
          life: 0.9,
        });
        if (st.combo >= 2) playPowerUp();
        else playPoint();
        triggerHaptic('medium');
      }
      return true;
    };

    const drawTrapezoid = (
      sideAngle: number,
      innerR: number,
      outerR: number,
      color: string,
      cx: number,
      cy: number,
      insetAngle = 0.045
    ) => {
      const a0 = sideAngle - Math.PI / 6 + insetAngle;
      const a1 = sideAngle + Math.PI / 6 - insetAngle;
      const p1x = cx + Math.cos(a0) * innerR;
      const p1y = cy + Math.sin(a0) * innerR;
      const p2x = cx + Math.cos(a1) * innerR;
      const p2y = cy + Math.sin(a1) * innerR;
      const p3x = cx + Math.cos(a1) * outerR;
      const p3y = cy + Math.sin(a1) * outerR;
      const p4x = cx + Math.cos(a0) * outerR;
      const p4y = cy + Math.sin(a0) * outerR;

      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.lineTo(p4x, p4y);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const cy = H / 2;

      // Smooth spring rotation
      st.currentAngle += (st.targetAngle - st.currentAngle) * Math.min(1, dt * 16);
      st.shake = Math.max(0, st.shake - dt * 2.2);

      if (st.phase === 'title') {
        st.currentAngle += dt * 0.25;
      }

      if (st.phase === 'playing') {
        st.elapsed += dt;
        if (st.comboTimer > 0) {
          st.comboTimer = Math.max(0, st.comboTimer - dt);
          if (st.comboTimer === 0 && st.combo !== 1) {
            st.combo = 1;
            setCombo(1);
          }
        }

        const speedScale = 1 + Math.min(1.6, st.elapsed / 95);
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          const spawnInterval = Math.max(0.55, 1.48 - Math.min(0.85, st.elapsed / 85));
          st.spawnTimer = spawnInterval;
          const side = Math.floor(Math.random() * SIDES);
          // Slight bias toward matching existing color for fun combos
          const color =
            Math.random() < 0.25 && st.falling.length > 0
              ? st.falling[st.falling.length - 1].color
              : COLORS[Math.floor(Math.random() * COLORS.length)];
          st.falling.push({ side, dist: spawnDist, color, speed: 62 * speedScale });
          if (st.elapsed > 28 && Math.random() < 0.35) {
            const side2 = (side + 2 + Math.floor(Math.random() * 2)) % SIDES;
            st.falling.push({
              side: side2,
              dist: spawnDist + 10,
              color: COLORS[Math.floor(Math.random() * COLORS.length)],
              speed: 62 * speedScale,
            });
          }
        }

        let landedAny = false;
        for (let i = st.falling.length - 1; i >= 0; i--) {
          const b = st.falling[i];
          const dropMult = st.fastDrop ? 3.2 : 1;
          b.dist -= b.speed * dropMult * dt;
          const laneIdx = (b.side - st.rotation + SIDES * 20) % SIDES;
          const targetDist = hexRadius + st.lanes[laneIdx].length * (blockH + 2) + 4;
          if (b.dist <= targetDist) {
            st.lanes[laneIdx].push(b.color);
            st.falling.splice(i, 1);
            landedAny = true;
            if (st.lanes[laneIdx].length > MAX_STACK) {
              st.phase = 'gameover';
              setPhase('gameover');
              playGameOver();
              triggerHaptic('warning');
            }
          }
        }

        if (landedAny && st.phase === 'playing') {
          let guard = 0;
          while (resolveMatches(cx, cy) && guard < 8) {
            guard++;
          }
        }
      }

      // Particles & waves update
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) st.particles.splice(i, 1);
      }
      for (let i = st.popups.length - 1; i >= 0; i--) {
        const pop = st.popups[i];
        pop.y -= 32 * dt;
        pop.life -= dt;
        if (pop.life <= 0) st.popups.splice(i, 1);
      }
      for (let i = st.waves.length - 1; i >= 0; i--) {
        const w = st.waves[i];
        w.r += 240 * dt;
        w.alpha -= 1.8 * dt;
        if (w.alpha <= 0) st.waves.splice(i, 1);
      }

      // --- Draw Frame ---
      ctx.save();
      if (st.shake > 0) {
        const sx = (Math.random() - 0.5) * 9 * st.shake;
        const sy = (Math.random() - 0.5) * 9 * st.shake;
        ctx.translate(sx, sy);
      }

      // Deep radial space-glass backdrop
      const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 240);
      bg.addColorStop(0, '#13203d');
      bg.addColorStop(0.55, '#0b1224');
      bg.addColorStop(1, '#040812');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Outer danger hexagon frame
      const maxR = hexRadius + MAX_STACK * (blockH + 2) + 8;
      let maxLaneLen = 0;
      for (const l of st.lanes) maxLaneLen = Math.max(maxLaneLen, l.length);
      ctx.beginPath();
      for (let i = 0; i < SIDES; i++) {
        const a = -Math.PI / 2 - Math.PI / 6 + i * (Math.PI / 3);
        const px = cx + Math.cos(a) * maxR;
        const py = cy + Math.sin(a) * maxR;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle =
        maxLaneLen >= MAX_STACK - 1
          ? `rgba(251, 113, 133, ${0.55 + Math.sin(now / 120) * 0.35})`
          : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = maxLaneLen >= MAX_STACK - 1 ? 3 : 2;
      ctx.stroke();

      // Subtle guide spokes
      for (let i = 0; i < SIDES; i++) {
        const a = -Math.PI / 2 - Math.PI / 6 + i * (Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * hexRadius, cy + Math.sin(a) * hexRadius);
        ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Shockwave rings
      for (const w of st.waves) {
        ctx.beginPath();
        ctx.arc(cx, cy, w.r, 0, Math.PI * 2);
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Stacked blocks (rotate with hexagon)
      for (let lane = 0; lane < SIDES; lane++) {
        const ang = -Math.PI / 2 + lane * (Math.PI / 3) + st.currentAngle;
        st.lanes[lane].forEach((c, idx) => {
          const inner = hexRadius + idx * (blockH + 2) + 3;
          drawTrapezoid(ang, inner, inner + blockH, c, cx, cy);
        });
      }

      // Falling blocks (fixed world sides)
      for (const b of st.falling) {
        const ang = -Math.PI / 2 + b.side * (Math.PI / 3);
        drawTrapezoid(ang, b.dist, b.dist + blockH, b.color, cx, cy, 0.065);
      }

      // Central Hexagon Core
      ctx.beginPath();
      for (let i = 0; i < SIDES; i++) {
        const a = -Math.PI / 2 - Math.PI / 6 + i * (Math.PI / 3) + st.currentAngle;
        const px = cx + Math.cos(a) * hexRadius;
        const py = cy + Math.sin(a) * hexRadius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const coreGrad = ctx.createRadialGradient(cx - 10, cy - 12, 8, cx, cy, hexRadius);
      coreGrad.addColorStop(0, '#334155');
      coreGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Combo progress ring inside core
      if (st.comboTimer > 0) {
        const frac = st.comboTimer / 4.2;
        ctx.beginPath();
        ctx.arc(cx, cy, hexRadius - 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      // Score readout inside core
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(st.score), cx, st.combo > 1 ? cy - 5 : cy);
      if (st.combo > 1) {
        ctx.fillStyle = '#facc15';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`×${st.combo}`, cx, cy + 15);
      }

      // Particles
      for (const p of st.particles) {
        ctx.globalAlpha = Math.max(0, p.life * 1.4);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      for (const pop of st.popups) {
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.fillStyle = pop.color;
        ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="min-h-full bg-slate-950 text-white p-3 sm:p-6 flex flex-col items-center justify-center gap-4">
      <div className="w-full max-w-[440px] flex items-center justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
            <span>هگستریس</span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 border border-sky-400/30">
              Web Games
            </span>
          </h2>
          <p className="text-[11px] text-slate-400">شش‌ضلعی را بچرخانید و ۳ رنگ همسان بسازید</p>
        </div>
        <div className="flex items-center gap-3 font-num text-xs">
          <div className="text-center">
            <div className="text-slate-400 text-[10px]">ضریب</div>
            <div className="font-bold text-amber-300">×{combo}</div>
          </div>
          <div className="text-center">
            <div className="text-slate-400 text-[10px]">رکورد</div>
            <div className="font-bold text-emerald-300">{best}</div>
          </div>
          {phase === 'playing' || phase === 'paused' ? (
            <button
              onClick={togglePause}
              aria-label="توقف یا ادامه"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
            >
              {phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          ) : null}
        </div>
      </div>

      <div className="relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl w-full max-w-[440px] aspect-square">
        <canvas
          ref={canvasRef}
          width={440}
          height={440}
          className="w-full h-full block touch-none"
        />

        {phase === 'title' && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-4">
            <div className="space-y-1">
              <div className="text-3xl font-black bg-gradient-to-r from-sky-300 via-amber-200 to-rose-300 bg-clip-text text-transparent">
                هگستریس
              </div>
              <p className="text-xs text-slate-300 max-w-[260px]">
                الهام‌گرفته از مجموعه متن‌باز GitHub Web Games. با کلیدهای چپ و راست یا دکمه‌های لمسی بچرخانید!
              </p>
            </div>
            <button
              onClick={resetGame}
              className="px-7 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-bold text-sm shadow-lg hover:scale-105 active:scale-95 transition-transform inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>شروع بازی</span>
            </button>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
            <div className="text-xl font-bold">متوقف شده</div>
            <button
              onClick={togglePause}
              className="px-6 py-2.5 rounded-2xl bg-sky-500 font-bold text-sm"
            >
              ادامه بازی
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3.5 p-6 text-center">
            <div className="text-2xl font-black text-rose-400">پایان بازی</div>
            <div className="flex items-center gap-6 font-num">
              <div>
                <div className="text-[11px] text-slate-400">امتیاز</div>
                <div className="text-2xl font-bold">{score}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">بهترین رکورد</div>
                <div className="text-2xl font-bold text-amber-300">{best}</div>
              </div>
            </div>
            <HextrisAward score={score} />
            <button
              onClick={resetGame}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-500 font-bold text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>دوباره بازی کن</span>
            </button>
          </div>
        )}
      </div>

      {/* Tactile touch controls */}
      <div className="w-full max-w-[440px] grid grid-cols-3 gap-2.5" dir="ltr">
        <button
          onClick={() => rotate(-1)}
          aria-label="چرخش به چپ"
          className="h-12 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center border border-white/10"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onPointerDown={() => { stRef.current.fastDrop = true; }}
          onPointerUp={() => { stRef.current.fastDrop = false; }}
          onPointerLeave={() => { stRef.current.fastDrop = false; }}
          aria-label="سرعت بیشتر"
          className="h-12 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 transition-all flex items-center justify-center gap-1 text-xs font-bold text-amber-200 border border-amber-400/30"
        >
          <FastForward className="w-4 h-4" />
          <span>سقوط سریع</span>
        </button>
        <button
          onClick={() => rotate(1)}
          aria-label="چرخش به راست"
          className="h-12 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-95 transition-all flex items-center justify-center border border-white/10"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

function HextrisAward({ score }: { score: number }) {
  const award = useLeaderboardAward('hextris', true, score, false, score);
  return <LeaderboardAwardPill award={award} />;
}
