import { useEffect, useState } from 'react';
import { Clock, Flag, Globe, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { triggerHaptic } from '../../utils/eitaa';
import { playTap } from '../../utils/soundFx';

interface ClockAppProps {
  timerRemaining: number;
  timerTotal: number;
  timerRunning: boolean;
  onStartTimer: (totalSec: number) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
}

const WORLD_CITIES = [
  { name: 'تهران', tz: 'Asia/Tehran' },
  { name: 'دبی', tz: 'Asia/Dubai' },
  { name: 'استانبول', tz: 'Europe/Istanbul' },
  { name: 'لندن', tz: 'Europe/London' },
  { name: 'توکیو', tz: 'Asia/Tokyo' },
  { name: 'نیویورک', tz: 'America/New_York' },
];

function formatStopwatch(ms: number): string {
  const centi = Math.floor((ms % 1000) / 10);
  const totalSec = Math.floor(ms / 1000);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60) % 60;
  const h = Math.floor(totalSec / 3600);
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(centi).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(centi).padStart(2, '0')}`;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function ClockApp({
  timerRemaining,
  timerTotal,
  timerRunning,
  onStartTimer,
  onToggleTimer,
  onResetTimer,
}: ClockAppProps) {
  const [tab, setTab] = useState<'world' | 'stopwatch' | 'timer'>('timer');
  const [now, setNow] = useState(() => new Date());

  // Stopwatch state
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!swRunning) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const curr = performance.now();
      setSwMs((prev) => prev + (curr - last));
      last = curr;
    }, 33);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const progress = timerTotal > 0 ? timerRemaining / timerTotal : 0;
  const ringR = 88;
  const ringC = 2 * Math.PI * ringR;

  return (
    <div className="min-h-full bg-slate-950 text-white p-4 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Segmented Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-900 border border-white/10 max-w-md mx-auto">
          <button
            onClick={() => setTab('world')}
            className={`py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all ${
              tab === 'world' ? 'bg-amber-500 text-slate-950 shadow-sm font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>ساعت جهان</span>
          </button>
          <button
            onClick={() => setTab('stopwatch')}
            className={`py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all ${
              tab === 'stopwatch' ? 'bg-amber-500 text-slate-950 shadow-sm font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>کرنومتر</span>
          </button>
          <button
            onClick={() => setTab('timer')}
            className={`py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all ${
              tab === 'timer' ? 'bg-amber-500 text-slate-950 shadow-sm font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>تایمر</span>
          </button>
        </div>

        {/* World Clocks */}
        {tab === 'world' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-os-sheet">
            {WORLD_CITIES.map((c) => {
              const t = new Intl.DateTimeFormat('fa-IR', {
                timeZone: c.tz,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }).format(now);
              const d = new Intl.DateTimeFormat('fa-IR', {
                timeZone: c.tz,
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              }).format(now);
              return (
                <div
                  key={c.tz}
                  className="rounded-3xl bg-slate-900 border border-white/10 p-5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-lg font-bold">{c.name}</div>
                    <div className="text-xs text-slate-400 mt-1">{d}</div>
                  </div>
                  <div className="text-2xl font-bold font-mono-num text-amber-300" dir="ltr">
                    {t}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Stopwatch */}
        {tab === 'stopwatch' && (
          <div className="space-y-6 animate-os-sheet text-center">
            <div className="py-8">
              <div className="text-5xl sm:text-7xl font-light font-mono-num tracking-tight" dir="ltr">
                {formatStopwatch(swMs)}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => {
                  playTap();
                  if (swRunning) {
                    setLaps((prev) => [swMs, ...prev]);
                  } else {
                    setSwMs(0);
                    setLaps([]);
                  }
                }}
                className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-transform active:scale-95"
              >
                {swRunning ? <Flag className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
                <span>{swRunning ? 'ثبت دور' : 'بازنشانی'}</span>
              </button>
              <button
                onClick={() => {
                  playTap();
                  triggerHaptic('medium');
                  setSwRunning((r) => !r);
                }}
                className={`w-20 h-20 rounded-full text-sm font-bold flex flex-col items-center justify-center gap-1 transition-transform active:scale-95 shadow-lg ${
                  swRunning
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                }`}
              >
                {swRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{swRunning ? 'توقف' : 'شروع'}</span>
              </button>
            </div>

            {laps.length > 0 && (
              <div className="max-w-sm mx-auto rounded-2xl bg-slate-900 border border-white/10 divide-y divide-white/10 max-h-52 overflow-y-auto os-scroll">
                {laps.map((lap, idx) => (
                  <div key={idx} className="px-4 py-2.5 flex items-center justify-between text-sm font-num">
                    <span className="text-slate-400">دور {laps.length - idx}</span>
                    <span className="font-mono-num" dir="ltr">
                      {formatStopwatch(lap)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Timer */}
        {tab === 'timer' && (
          <div className="space-y-6 animate-os-sheet flex flex-col items-center">
            <div className="relative w-56 h-56 flex items-center justify-center">
              <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                <circle cx="100" cy="100" r={ringR} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                <circle
                  cx="100"
                  cy="100"
                  r={ringR}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringC * (1 - progress)}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-4xl sm:text-5xl font-light font-mono-num" dir="ltr">
                  {formatTimer(timerRemaining)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {timerRunning ? 'در جزیره هوشمند فعال است' : 'آماده شروع'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {[
                { label: '۱ دقیقه', sec: 60 },
                { label: '۳ دقیقه', sec: 180 },
                { label: '۵ دقیقه', sec: 300 },
                { label: '۱۰ دقیقه', sec: 600 },
              ].map((preset) => (
                <button
                  key={preset.sec}
                  onClick={() => {
                    playTap();
                    onStartTimer(preset.sec);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-medium transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  playTap();
                  onResetTimer();
                }}
                className="w-16 h-16 rounded-full bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex flex-col items-center justify-center gap-1"
              >
                <RotateCcw className="w-4 h-4" />
                <span>صفر</span>
              </button>
              <button
                onClick={() => {
                  playTap();
                  triggerHaptic('medium');
                  onToggleTimer();
                }}
                className={`w-20 h-20 rounded-full text-sm font-bold flex flex-col items-center justify-center gap-1 shadow-lg ${
                  timerRunning
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                }`}
              >
                {timerRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{timerRunning ? 'توقف' : 'شروع'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
