import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { triggerHaptic } from '../../utils/eitaa';
import { playBounce, playGameOver, playPowerUp } from '../../utils/soundFx';
import { LeaderboardAwardPill, useLeaderboardAward } from './LeaderboardAwardBadge';

const BEST_KEY = 'eitaaos_tower_best';

interface Block3D {
  x: number;
  z: number;
  w: number;
  d: number;
  hue: number;
}

interface FallingSlice {
  x: number;
  z: number;
  y: number;
  vy: number;
  w: number;
  d: number;
  hue: number;
  alpha: number;
}

interface Ripple {
  x: number;
  z: number;
  w: number;
  d: number;
  level: number;
  life: number;
}

function adjustHueColor(hue: number, s: number, l: number) {
  return `hsl(${((hue % 360) + 360) % 360}, ${s}%, ${l}%)`;
}

export function GameTower() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'title' | 'playing' | 'gameover'>('title');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const stRef = useRef({
    phase: 'title' as 'title' | 'playing' | 'gameover',
    stack: [{ x: 0, z: 0, w: 120, d: 120, hue: 205 }] as Block3D[],
    active: { x: -160, z: 0, w: 120, d: 120, hue: 215, axis: 'x' as 'x' | 'z', dir: 1, speed: 155 },
    slices: [] as FallingSlice[],
    ripples: [] as Ripple[],
    camY: 0,
    score: 0,
    streak: 0,
    popup: '' as string,
    popupLife: 0,
  });

  const saveBest = (val: number) => {
    setBest((prev) => {
      if (val > prev) {
        try {
          localStorage.setItem(BEST_KEY, String(val));
        } catch {}
        return val;
      }
      return prev;
    });
  };

  const spawnNext = () => {
    const st = stRef.current;
    const top = st.stack[st.stack.length - 1];
    const axis = st.stack.length % 2 === 1 ? 'x' : 'z';
    const nextHue = top.hue + 11;
    st.active = {
      x: axis === 'x' ? -155 : top.x,
      z: axis === 'z' ? -155 : top.z,
      w: top.w,
      d: top.d,
      hue: nextHue,
      axis,
      dir: 1,
      speed: Math.min(310, 150 + st.stack.length * 4.2),
    };
  };

  const startGame = () => {
    const st = stRef.current;
    st.phase = 'playing';
    st.stack = [{ x: 0, z: 0, w: 120, d: 120, hue: 205 }];
    st.slices = [];
    st.ripples = [];
    st.camY = 0;
    st.score = 0;
    st.streak = 0;
    st.popup = '';
    st.popupLife = 0;
    setScore(0);
    setStreak(0);
    setPhase('playing');
    spawnNext();
  };

  const dropBlock = () => {
    const st = stRef.current;
    if (st.phase !== 'playing') {
      startGame();
      return;
    }

    const top = st.stack[st.stack.length - 1];
    const act = st.active;
    const level = st.stack.length;

    if (act.axis === 'x') {
      const delta = act.x - top.x;
      const absD = Math.abs(delta);
      if (absD <= 5.5) {
        // PERFECT snap!
        st.streak += 1;
        setStreak(st.streak);
        const bonusW = st.streak >= 3 ? Math.min(120, top.w + 6) : top.w;
        st.stack.push({ x: top.x, z: top.z, w: bonusW, d: top.d, hue: act.hue });
        st.ripples.push({ x: top.x, z: top.z, w: bonusW, d: top.d, level, life: 1 });
        st.popup = st.streak >= 3 ? `عالی! ×${st.streak}` : 'دقیق!';
        st.popupLife = 0.85;
        playPowerUp();
        triggerHaptic('medium');
      } else {
        const overlap = top.w - absD;
        if (overlap <= 0) {
          st.slices.push({ x: act.x, z: act.z, y: level, vy: 0, w: act.w, d: act.d, hue: act.hue, alpha: 1 });
          st.phase = 'gameover';
          setPhase('gameover');
          playGameOver();
          triggerHaptic('warning');
          return;
        }
        st.streak = 0;
        setStreak(0);
        const nextX = delta > 0 ? top.x + delta / 2 : top.x - absD / 2;
        st.stack.push({ x: nextX, z: top.z, w: overlap, d: top.d, hue: act.hue });
        const cutX = delta > 0 ? nextX + overlap / 2 + absD / 2 : nextX - overlap / 2 - absD / 2;
        st.slices.push({ x: cutX, z: top.z, y: level, vy: 0, w: absD, d: top.d, hue: act.hue, alpha: 1 });
        playBounce();
        triggerHaptic('light');
      }
    } else {
      const delta = act.z - top.z;
      const absD = Math.abs(delta);
      if (absD <= 5.5) {
        st.streak += 1;
        setStreak(st.streak);
        const bonusD = st.streak >= 3 ? Math.min(120, top.d + 6) : top.d;
        st.stack.push({ x: top.x, z: top.z, w: top.w, d: bonusD, hue: act.hue });
        st.ripples.push({ x: top.x, z: top.z, w: top.w, d: bonusD, level, life: 1 });
        st.popup = st.streak >= 3 ? `عالی! ×${st.streak}` : 'دقیق!';
        st.popupLife = 0.85;
        playPowerUp();
        triggerHaptic('medium');
      } else {
        const overlap = top.d - absD;
        if (overlap <= 0) {
          st.slices.push({ x: act.x, z: act.z, y: level, vy: 0, w: act.w, d: act.d, hue: act.hue, alpha: 1 });
          st.phase = 'gameover';
          setPhase('gameover');
          playGameOver();
          triggerHaptic('warning');
          return;
        }
        st.streak = 0;
        setStreak(0);
        const nextZ = delta > 0 ? top.z + delta / 2 : top.z - absD / 2;
        st.stack.push({ x: top.x, z: nextZ, w: top.w, d: overlap, hue: act.hue });
        const cutZ = delta > 0 ? nextZ + overlap / 2 + absD / 2 : nextZ - overlap / 2 - absD / 2;
        st.slices.push({ x: top.x, z: cutZ, y: level, vy: 0, w: top.w, d: absD, hue: act.hue, alpha: 1 });
        playBounce();
        triggerHaptic('light');
      }
    }

    st.score += 1;
    setScore(st.score);
    saveBest(st.score);
    spawnNext();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        dropBlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const blockH = 24;
    const isoX = (x: number, z: number) => (x - z) * 0.86;
    const isoY = (x: number, z: number, level: number, camY: number) =>
      (x + z) * 0.45 - level * blockH + camY;

    const drawBox = (
      cx: number,
      cy: number,
      x: number,
      z: number,
      w: number,
      d: number,
      level: number,
      camY: number,
      hue: number,
      alpha = 1
    ) => {
      const hw = w / 2;
      const hd = d / 2;
      const pTop = (dx: number, dz: number) => ({
        x: cx + isoX(x + dx, z + dz),
        y: cy + isoY(x + dx, z + dz, level + 1, camY),
      });
      const pBot = (dx: number, dz: number) => ({
        x: cx + isoX(x + dx, z + dz),
        y: cy + isoY(x + dx, z + dz, level, camY),
      });

      ctx.globalAlpha = alpha;

      // Top face
      const t0 = pTop(-hw, -hd);
      const t1 = pTop(hw, -hd);
      const t2 = pTop(hw, hd);
      const t3 = pTop(-hw, hd);
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.lineTo(t3.x, t3.y);
      ctx.closePath();
      ctx.fillStyle = adjustHueColor(hue, 72, 66);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Left face (front-left)
      const b3 = pBot(-hw, hd);
      const b2 = pBot(hw, hd);
      ctx.beginPath();
      ctx.moveTo(t3.x, t3.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(b3.x, b3.y);
      ctx.closePath();
      ctx.fillStyle = adjustHueColor(hue, 65, 50);
      ctx.fill();

      // Right face (front-right)
      const b1 = pBot(hw, -hd);
      ctx.beginPath();
      ctx.moveTo(t2.x, t2.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.closePath();
      ctx.fillStyle = adjustHueColor(hue, 60, 36);
      ctx.fill();

      ctx.globalAlpha = 1;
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
      const baseCy = H * 0.68;

      if (st.phase === 'playing') {
        const act = st.active;
        if (act.axis === 'x') {
          act.x += act.dir * act.speed * dt;
          if (act.x > 165) { act.x = 165; act.dir = -1; }
          if (act.x < -165) { act.x = -165; act.dir = 1; }
        } else {
          act.z += act.dir * act.speed * dt;
          if (act.z > 165) { act.z = 165; act.dir = -1; }
          if (act.z < -165) { act.z = -165; act.dir = 1; }
        }
      }

      const targetCamY = Math.max(0, (st.stack.length - 4) * blockH);
      st.camY += (targetCamY - st.camY) * Math.min(1, dt * 6);

      for (let i = st.slices.length - 1; i >= 0; i--) {
        const sl = st.slices[i];
        sl.vy -= 14 * dt;
        sl.y += sl.vy * dt;
        sl.alpha -= 1.2 * dt;
        if (sl.alpha <= 0) st.slices.splice(i, 1);
      }

      for (let i = st.ripples.length - 1; i >= 0; i--) {
        st.ripples[i].life -= dt * 1.9;
        if (st.ripples[i].life <= 0) st.ripples.splice(i, 1);
      }

      if (st.popupLife > 0) st.popupLife = Math.max(0, st.popupLife - dt);

      // Sky gradient evolves smoothly with height
      const skyHue = (210 + st.score * 4) % 360;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, adjustHueColor(skyHue, 52, 16));
      sky.addColorStop(0.55, adjustHueColor(skyHue + 28, 48, 28));
      sky.addColorStop(1, adjustHueColor(skyHue + 52, 56, 38));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Subtle atmospheric glow
      const glow = ctx.createRadialGradient(cx, H * 0.25, 10, cx, H * 0.25, 220);
      glow.addColorStop(0, 'rgba(255,255,255,0.16)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Draw stack
      const startIdx = Math.max(0, st.stack.length - 18);
      for (let i = startIdx; i < st.stack.length; i++) {
        const b = st.stack[i];
        drawBox(cx, baseCy, b.x, b.z, b.w, b.d, i, st.camY, b.hue);
      }

      // Falling cut slices
      for (const sl of st.slices) {
        drawBox(cx, baseCy, sl.x, sl.z, sl.w, sl.d, sl.y, st.camY, sl.hue, Math.max(0, sl.alpha));
      }

      // Active moving slab
      if (st.phase === 'playing') {
        const a = st.active;
        drawBox(cx, baseCy, a.x, a.z, a.w, a.d, st.stack.length, st.camY, a.hue);
      }

      // Perfect alignment golden ripples
      for (const r of st.ripples) {
        const expand = (1 - r.life) * 28;
        const hw = r.w / 2 + expand;
        const hd = r.d / 2 + expand;
        const lvl = r.level + 1;
        ctx.beginPath();
        const pts = [
          [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd],
        ];
        pts.forEach(([dx, dz], i) => {
          const px = cx + isoX(r.x + dx, r.z + dz);
          const py = baseCy + isoY(r.x + dx, r.z + dz, lvl, st.camY);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, r.life)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Giant airy score behind top
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(st.score), cx, 78);

      if (st.popupLife > 0 && st.popup) {
        ctx.globalAlpha = st.popupLife;
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 18px "Vazirmatn", sans-serif';
        ctx.fillText(st.popup, cx, 114 - (1 - st.popupLife) * 18);
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="min-h-full bg-slate-950 text-white p-3 sm:p-6 flex flex-col items-center justify-center gap-4">
      <div className="w-full max-w-[400px] flex items-center justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
            <span>برج تعادل</span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-200 border border-amber-400/30">
              Web Games
            </span>
          </h2>
          <p className="text-[11px] text-slate-400">روی صفحه یا Space بزنید تا طبقه بعدی دقیق بنشیند</p>
        </div>
        <div className="flex items-center gap-3 font-num text-xs">
          {streak >= 2 && <span className="text-amber-300 font-bold">دقیق ×{streak}</span>}
          <div className="text-center">
            <div className="text-slate-400 text-[10px]">رکورد</div>
            <div className="font-bold text-emerald-300">{best}</div>
          </div>
        </div>
      </div>

      <div
        onClick={dropBlock}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') dropBlock(); }}
        className="relative rounded-3xl overflow-hidden border border-white/20 shadow-2xl w-full max-w-[400px] aspect-[4/5] cursor-pointer select-none"
      >
        <canvas ref={canvasRef} width={400} height={500} className="w-full h-full block" />

        {phase === 'title' && (
          <div className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px] flex flex-col items-center justify-center gap-4 p-6 text-center">
            <div className="text-3xl font-black drop-shadow-lg">برج تعادل</div>
            <button
              onClick={(e) => { e.stopPropagation(); startGame(); }}
              className="px-7 py-3 rounded-2xl bg-white text-slate-950 font-extrabold text-sm shadow-xl hover:scale-105 active:scale-95 transition-transform inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>شروع ساخت برج</span>
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/72 backdrop-blur-sm flex flex-col items-center justify-center gap-3.5 p-6 text-center">
            <div className="text-2xl font-black text-amber-300">برج فروریخت</div>
            <div className="flex items-center gap-6 font-num">
              <div>
                <div className="text-[11px] text-slate-300">طبقات</div>
                <div className="text-3xl font-bold">{score}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-300">بهترین رکورد</div>
                <div className="text-3xl font-bold text-amber-300">{best}</div>
              </div>
            </div>
            <TowerAward score={score} />
            <button
              onClick={(e) => { e.stopPropagation(); startGame(); }}
              className="px-6 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ساخت دوباره</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function TowerAward({ score }: { score: number }) {
  const award = useLeaderboardAward('tower', true, score, false, score);
  return <LeaderboardAwardPill award={award} />;
}
