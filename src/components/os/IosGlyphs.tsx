import { memo, useEffect, useState } from 'react';
import type { AppId } from '../../types/os';

const CLOCK_TICKS = Array.from({ length: 12 }, (_, i) => {
  const ang = (i * 30 * Math.PI) / 180;
  const r1 = i % 3 === 0 ? 17.5 : 19;
  const r2 = 21.5;
  return {
    i,
    x1: 32 + Math.sin(ang) * r1,
    y1: 32 - Math.cos(ang) * r1,
    x2: 32 + Math.sin(ang) * r2,
    y2: 32 - Math.cos(ang) * r2,
    major: i % 3 === 0,
  };
});

const LiveClockGlyph = memo(function LiveClockGlyph() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    let id: number | null = null;
    const start = () => {
      if (id !== null || document.hidden) return;
      setTime(new Date());
      id = window.setInterval(() => setTime(new Date()), 1000);
    };
    const stop = () => {
      if (id !== null) {
        window.clearInterval(id);
        id = null;
      }
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  const sec = time.getSeconds();
  const min = time.getMinutes() + sec / 60;
  const hr = (time.getHours() % 12) + min / 60;

  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <defs>
        <linearGradient id="clkBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f2937" />
          <stop offset="100%" stopColor="#030712" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill="url(#clkBg)" />
      <circle cx="32" cy="32" r="24" fill="#f8fafc" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="#e2e8f0" strokeWidth="1" />
      {CLOCK_TICKS.map((t) => (
        <line
          key={t.i}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={t.major ? '#0f172a' : '#64748b'}
          strokeWidth={t.major ? 2 : 1.2}
          strokeLinecap="round"
        />
      ))}
      {/* Hour hand */}
      <line
        x1="32"
        y1="32"
        x2="32"
        y2="20"
        stroke="#0f172a"
        strokeWidth="3"
        strokeLinecap="round"
        transform={`rotate(${hr * 30} 32 32)`}
      />
      {/* Minute hand */}
      <line
        x1="32"
        y1="32"
        x2="32"
        y2="15"
        stroke="#1e293b"
        strokeWidth="2.2"
        strokeLinecap="round"
        transform={`rotate(${min * 6} 32 32)`}
      />
      {/* Second hand */}
      <line
        x1="32"
        y1="36"
        x2="32"
        y2="13"
        stroke="#f97316"
        strokeWidth="1.2"
        strokeLinecap="round"
        transform={`rotate(${sec * 6} 32 32)`}
      />
      <circle cx="32" cy="32" r="2.2" fill="#f97316" />
      <circle cx="32" cy="32" r="1" fill="#fff" />
    </svg>
  );
});

export const IosAppGlyph = memo(function IosAppGlyph({ id }: { id: AppId }) {
  switch (id) {
    case 'weather':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="wBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d4ed8" />
              <stop offset="55%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
            <radialGradient id="wSun" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="70%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#f59e0b" />
            </radialGradient>
            <linearGradient id="wCloud" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#dbeafe" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#wBg)" />
          <circle cx="39" cy="24" r="13" fill="#fde047" opacity="0.22" />
          <circle cx="39" cy="24" r="9.5" fill="url(#wSun)" />
          <path
            d="M17 44h26a9 9 0 0 0 1.4-17.9A12 12 0 0 0 21.5 23a8.5 8.5 0 0 0-4.5 21Z"
            fill="url(#wCloud)"
            filter="drop-shadow(0 3px 4px rgba(15,23,42,0.2))"
          />
        </svg>
      );

    case 'markets':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="mBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#064e3b" />
            </linearGradient>
            <linearGradient id="mArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#mBg)" />
          <g stroke="rgba(255,255,255,0.09)" strokeWidth="1">
            <line x1="0" y1="20" x2="64" y2="20" />
            <line x1="0" y1="36" x2="64" y2="36" />
            <line x1="20" y1="0" x2="20" y2="64" />
            <line x1="44" y1="0" x2="44" y2="64" />
          </g>
          <path d="M8 46 L20 35 L29 40 L40 24 L56 16 L56 56 L8 56 Z" fill="url(#mArea)" />
          <path
            d="M8 46 L20 35 L29 40 L40 24 L56 16"
            fill="none"
            stroke="#34d399"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="56" cy="16" r="4.5" fill="#fef08a" stroke="#065f46" strokeWidth="1.8" />
        </svg>
      );

    case 'spy':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="spBg2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#090d16" />
              <stop offset="52%" stopColor="#172554" />
              <stop offset="100%" stopColor="#0f766e" />
            </linearGradient>
            <linearGradient id="spHat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <linearGradient id="spBand" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="55%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <radialGradient id="spRadar" cx="50%" cy="50%" r="50%">
              <stop offset="65%" stopColor="rgba(45,212,191,0)" />
              <stop offset="100%" stopColor="rgba(45,212,191,0.28)" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" fill="url(#spBg2)" />
          {/* Subtle stealth radar rings */}
          <circle cx="32" cy="32" r="24" fill="url(#spRadar)" stroke="rgba(45,212,191,0.24)" strokeWidth="1" />
          <circle cx="32" cy="32" r="17" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.9" strokeDasharray="3 3" />
          {/* Modern upturned trench collar */}
          <path d="M13 54 L22 39 L32 45 L42 39 L51 54 Z" fill="#0b1220" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />
          <path d="M25 41 L32 46 L39 41" fill="none" stroke="#2dd4bf" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.65" />
          {/* Glowing stealth visor eyes */}
          <path d="M20.5 34.5 L28 33.2 L28.5 35.8 L21.5 36.8 Z" fill="#fef08a" />
          <path d="M43.5 34.5 L36 33.2 L35.5 35.8 L42.5 36.8 Z" fill="#fef08a" />
          {/* Sculpted noir fedora */}
          <path d="M10 27.5 Q32 23 54 27.5 Q32 32.5 10 27.5 Z" fill="#020617" />
          <path d="M19 26.5 L22.5 13.5 C25 11.2 39 11.2 41.5 13.5 L45 26.5 Z" fill="url(#spHat)" />
          <path d="M21 21.8 Q32 19.8 43 21.8 L43.8 24.8 Q32 22.8 20.2 24.8 Z" fill="url(#spBand)" />
          {/* Top-right specular brim gleam */}
          <path d="M24 14.5 L39 14.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" strokeLinecap="round" />
          {/* Live encrypted voice dot */}
          <circle cx="48.5" cy="48.5" r="7.5" fill="#10b981" stroke="#090d16" strokeWidth="2" />
          <rect x="46.8" y="44.5" width="3.4" height="5.2" rx="1.7" fill="#ffffff" />
          <path d="M45.2 48.2a3.3 3.3 0 0 0 6.6 0" fill="none" stroke="#ffffff" strokeWidth="1.15" strokeLinecap="round" />
        </svg>
      );

    case 'games':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="gBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#gBg)" />
          <rect x="10" y="21" width="44" height="24" rx="12" fill="#ffffff" filter="drop-shadow(0 4px 6px rgba(0,0,0,0.28))" />
          <rect x="19" y="28" width="4" height="10" rx="1.5" fill="#334155" />
          <rect x="16" y="31" width="10" height="4" rx="1.5" fill="#334155" />
          <circle cx="44" cy="29.5" r="2.6" fill="#f43f5e" />
          <circle cx="48" cy="33.5" r="2.6" fill="#3b82f6" />
          <circle cx="40" cy="33.5" r="2.6" fill="#10b981" />
          <circle cx="44" cy="37.5" r="2.6" fill="#f59e0b" />
        </svg>
      );

    case 'music':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="muBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="55%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#9f1239" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#muBg)" />
          <path
            d="M26 42 V19 L46 14 V37"
            fill="none"
            stroke="#fff"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M26 24 L46 19" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
          <ellipse cx="21" cy="43" rx="6.2" ry="4.8" fill="#fff" transform="rotate(-14 21 43)" />
          <ellipse cx="41" cy="38" rx="6.2" ry="4.8" fill="#fff" transform="rotate(-14 41 38)" />
        </svg>
      );

    case 'anime':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="anBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="50%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#anBg)" />
          <circle cx="48" cy="14" r="2.2" fill="#fef08a" />
          <circle cx="14" cy="18" r="1.4" fill="#fff" opacity="0.8" />
          <rect x="11" y="17" width="42" height="30" rx="8" fill="#0f172a" fillOpacity="0.45" stroke="#fff" strokeWidth="2.5" />
          <path d="M27 25 L41 32 L27 39 Z" fill="#fef08a" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
          <rect x="24" y="50" width="16" height="3" rx="1.5" fill="#fff" opacity="0.9" />
        </svg>
      );

    case 'xo':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="xoBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#xoBg)" />
          <g stroke="rgba(255,255,255,0.45)" strokeWidth="2.2" strokeLinecap="round">
            <line x1="32" y1="11" x2="32" y2="53" />
            <line x1="11" y1="32" x2="53" y2="32" />
          </g>
          <g stroke="#fbbf24" strokeWidth="4" strokeLinecap="round">
            <line x1="16" y1="16" x2="26" y2="26" />
            <line x1="26" y1="16" x2="16" y2="26" />
          </g>
          <circle cx="43" cy="21" r="6" fill="none" stroke="#fff" strokeWidth="3.8" />
          <circle cx="21" cy="43" r="6" fill="none" stroke="#fff" strokeWidth="3.8" />
          <g stroke="#fbbf24" strokeWidth="4" strokeLinecap="round">
            <line x1="38" y1="38" x2="48" y2="48" />
            <line x1="48" y1="38" x2="38" y2="48" />
          </g>
        </svg>
      );

    case 'hextris':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="hxBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e3a5f" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#hxBg)" />
          {/* Outer colored hexagon segments */}
          <polygon points="32,8 50,18 46,23 32,15" fill="#38bdf8" />
          <polygon points="52,21 52,43 46,40 46,24" fill="#fb7185" />
          <polygon points="50,46 32,56 32,49 46,41" fill="#facc15" />
          <polygon points="14,46 32,56 32,49 18,41" fill="#34d399" />
          <polygon points="12,21 12,43 18,40 18,24" fill="#a855f7" />
          <polygon points="32,8 14,18 18,23 32,15" fill="#fb923c" />
          {/* Inner dark core */}
          <polygon points="32,19 43,25.5 43,38.5 32,45 21,38.5 21,25.5" fill="#1e293b" stroke="#f8fafc" strokeWidth="2" />
          <circle cx="32" cy="32" r="4" fill="#fef08a" />
        </svg>
      );

    case 'tetris':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="ttBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#ttBg)" />
          {/* T-piece in purple */}
          <rect x="26" y="13" width="12" height="12" rx="3" fill="#a855f7" stroke="#e9d5ff" strokeWidth="1" />
          <rect x="13" y="26" width="12" height="12" rx="3" fill="#a855f7" stroke="#e9d5ff" strokeWidth="1" />
          <rect x="26" y="26" width="12" height="12" rx="3" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1" />
          <rect x="39" y="26" width="12" height="12" rx="3" fill="#a855f7" stroke="#e9d5ff" strokeWidth="1" />
          {/* Base pieces */}
          <rect x="13" y="42" width="12" height="11" rx="3" fill="#22d3ee" />
          <rect x="26" y="42" width="12" height="11" rx="3" fill="#facc15" />
          <rect x="39" y="42" width="12" height="11" rx="3" fill="#fb7185" />
        </svg>
      );

    case 'breakout':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="brBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#brBg)" />
          <rect x="9" y="12" width="14" height="7" rx="2.5" fill="#f43f5e" />
          <rect x="25" y="12" width="14" height="7" rx="2.5" fill="#fb923c" />
          <rect x="41" y="12" width="14" height="7" rx="2.5" fill="#facc15" />
          <rect x="9" y="22" width="14" height="7" rx="2.5" fill="#38bdf8" />
          <rect x="41" y="22" width="14" height="7" rx="2.5" fill="#34d399" />
          <path d="M32 31 L36 42" stroke="rgba(253,224,71,0.4)" strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="30" r="5" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.2" />
          <rect x="16" y="48" width="32" height="6.5" rx="3.2" fill="#f8fafc" />
        </svg>
      );

    case 'puzzle2048':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="p2Bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#p2Bg)" />
          <rect x="9" y="9" width="21" height="21" rx="5.5" fill="#fef3c7" />
          <rect x="34" y="9" width="21" height="21" rx="5.5" fill="#fb923c" />
          <rect x="9" y="34" width="21" height="21" rx="5.5" fill="#f43f5e" />
          <rect x="34" y="34" width="21" height="21" rx="5.5" fill="#fde047" />
          <text x="19.5" y="24.5" textAnchor="middle" fill="#78350f" fontSize="13" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">2</text>
          <text x="44.5" y="24.5" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">4</text>
          <text x="19.5" y="49.5" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">8</text>
          <text x="44.5" y="49.5" textAnchor="middle" fill="#713f12" fontSize="11.5" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">16</text>
        </svg>
      );

    case 'tower':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="twBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#twBg)" />
          {/* Isometric stacked blocks */}
          <polygon points="32,37 50,45 32,53 14,45" fill="#38bdf8" />
          <polygon points="14,45 32,53 32,58 14,50" fill="#0284c7" />
          <polygon points="50,45 32,53 32,58 50,50" fill="#0369a1" />
          <polygon points="32,26 48,33 32,40 16,33" fill="#a78bfa" />
          <polygon points="16,33 32,40 32,45 16,38" fill="#7c3aed" />
          <polygon points="48,33 32,40 32,45 48,38" fill="#5b21b6" />
          <polygon points="32,14 45,20 32,26 19,20" fill="#fde047" />
          <polygon points="19,20 32,26 32,31 19,25" fill="#f59e0b" />
          <polygon points="45,20 32,26 32,31 45,25" fill="#b45309" />
        </svg>
      );

    case 'calculator':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#18181b" />
          <rect x="10" y="9" width="44" height="12" rx="4" fill="#27272a" />
          <rect x="34" y="13" width="15" height="4" rx="2" fill="#e4e4e7" />
          <circle cx="17" cy="31" r="6" fill="#52525b" />
          <circle cx="32" cy="31" r="6" fill="#52525b" />
          <circle cx="47" cy="31" r="6" fill="#f97316" />
          <circle cx="17" cy="47" r="6" fill="#52525b" />
          <circle cx="32" cy="47" r="6" fill="#52525b" />
          <circle cx="47" cy="47" r="6" fill="#f97316" />
          <g stroke="#fff" strokeWidth="1.8" strokeLinecap="round">
            <line x1="14.5" y1="31" x2="19.5" y2="31" />
            <line x1="17" y1="28.5" x2="17" y2="33.5" />
            <line x1="29.5" y1="31" x2="34.5" y2="31" />
            <line x1="44.5" y1="45.2" x2="49.5" y2="45.2" />
            <line x1="44.5" y1="48.8" x2="49.5" y2="48.8" />
          </g>
        </svg>
      );

    case 'notes':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill="#f8fafc" />
          <rect width="64" height="18" fill="#facc15" />
          <line x1="0" y1="18" x2="64" y2="18" stroke="#eab308" strokeWidth="2" />
          <line x1="0" y1="22" x2="64" y2="22" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
          <g stroke="#cbd5e1" strokeWidth="2">
            <line x1="10" y1="32" x2="54" y2="32" />
            <line x1="10" y1="42" x2="54" y2="42" />
            <line x1="10" y1="52" x2="40" y2="52" />
          </g>
        </svg>
      );

    case 'clock':
      return <LiveClockGlyph />;

    case 'settings':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="stBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#stBg)" />
          <circle cx="32" cy="32" r="21" fill="#1e293b" />
          <g transform="translate(32 32)">
            {Array.from({ length: 12 }).map((_, i) => (
              <rect
                key={i}
                x="-3"
                y="-19.5"
                width="6"
                height="6"
                rx="1.5"
                fill="#cbd5e1"
                transform={`rotate(${i * 30})`}
              />
            ))}
            <circle r="14" fill="#cbd5e1" />
            <circle r="8.5" fill="#334155" />
            <circle r="4.5" fill="#94a3b8" />
          </g>
        </svg>
      );

    case 'quiz':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="qzBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="55%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#qzBg)" />
          <circle cx="32" cy="30" r="19" fill="rgba(255,255,255,0.16)" />
          <path
            d="M25 23.5c0-4 3.2-7 7.4-7 4.2 0 7.1 2.8 7.1 6.5 0 3.2-1.8 5-4.3 6.4-1.8 1-2.4 2-2.4 3.9v1.2"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32.7" cy="42.5" r="3" fill="#fef08a" />
          <path d="M47 13l1.3 3.2L51.5 17.5l-3.2 1.3L47 22l-1.3-3.2-3.2-1.3 3.2-1.3Z" fill="#fef08a" />
        </svg>
      );

    case 'dating':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="dtBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#c026d3" />
            </linearGradient>
            <radialGradient id="dtGlow" cx="30%" cy="22%" r="70%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.38)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" fill="url(#dtBg)" />
          <rect width="64" height="64" fill="url(#dtGlow)" />
          {/* Secondary translucent overlapping heart */}
          <path
            d="M39.5 41.5S27.5 34 27.5 25.4c0-3.9 3.1-6.7 6.8-6.7 2.2 0 4.1 1.1 5.2 2.9 1.1-1.8 3-2.9 5.2-2.9 3.7 0 6.8 2.8 6.8 6.7 0 8.6-12 16.1-12 16.1Z"
            fill="rgba(255,255,255,0.42)"
          />
          {/* Primary glossy chat-heart mark */}
          <path
            d="M27.5 48S12.5 38.6 12.5 27.8c0-4.9 3.9-8.5 8.6-8.5 2.8 0 5.1 1.4 6.4 3.6 1.3-2.2 3.6-3.6 6.4-3.6 4.7 0 8.6 3.6 8.6 8.5C42.5 38.6 27.5 48 27.5 48Z"
            fill="#ffffff"
          />
          {/* Subtle golden spark */}
          <path
            d="M47 12l1.2 2.8L51 16l-2.8 1.2L47 20l-1.2-2.8L43 16l2.8-1.2Z"
            fill="#fef08a"
          />
        </svg>
      );

    case 'aichat':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="aiBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="55%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#2dd4bf" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#aiBg)" />
          <path
            d="M32 11l3.6 10.6L46.2 25.2l-10.6 3.6L32 39.4l-3.6-10.6L17.8 25.2l10.6-3.6Z"
            fill="#ffffff"
          />
          <path d="M47 36l1.8 4.8L53.6 42.6l-4.8 1.8L47 49.2l-1.8-4.8-4.8-1.8 4.8-1.8Z" fill="#99f6e4" />
          <path d="M17 39l1.4 3.6L22 44l-3.6 1.4L17 49l-1.4-3.6L12 44l3.6-1.4Z" fill="#bae6fd" />
        </svg>
      );

    case 'negareno':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="ngBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f766e" />
              <stop offset="55%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#ngBg)" />
          <rect x="13" y="13" width="16" height="16" rx="4.5" fill="#10b981" stroke="#fff" strokeWidth="1.6" />
          <rect x="35" y="13" width="16" height="16" rx="4.5" fill="#fbbf24" stroke="#fff" strokeWidth="1.6" />
          <rect x="13" y="35" width="16" height="16" rx="4.5" fill="#f8fafc" stroke="#fff" strokeWidth="1.6" />
          <rect x="35" y="35" width="16" height="16" rx="4.5" fill="#38bdf8" stroke="#fff" strokeWidth="1.6" />
          <circle cx="21" cy="21" r="2.6" fill="#ffffff" />
          <circle cx="43" cy="21" r="2.6" fill="#78350f" />
          <circle cx="18" cy="40" r="1.9" fill="#0f172a" />
          <circle cx="24" cy="46" r="1.9" fill="#0f172a" />
          <path d="M43 39l1.8 3.2L48 44l-3.2 1.8L43 49l-1.8-3.2L38 44l3.2-1.8Z" fill="#fff" />
        </svg>
      );

    case 'camera':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="camBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3f3f46" />
              <stop offset="50%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>
            <linearGradient id="camRim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="45%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#f1f5f9" />
            </linearGradient>
            <radialGradient id="camLens" cx="38%" cy="34%" r="65%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="32%" stopColor="#1e3a8a" />
              <stop offset="68%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" fill="url(#camBg)" />
          {/* Camera body */}
          <path
            d="M12 22a6 6 0 0 1 6-6h6l2.4-3.6A2.8 2.8 0 0 1 28.7 11h6.6a2.8 2.8 0 0 1 2.3 1.4L40 16h6a6 6 0 0 1 6 6v23a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V22Z"
            fill="#27272a"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="1.2"
          />
          {/* Subtle top flash dot */}
          <circle cx="44" cy="23" r="2.2" fill="#fde047" />
          {/* Outer metallic lens ring */}
          <circle cx="32" cy="34" r="14.2" fill="url(#camRim)" />
          <circle cx="32" cy="34" r="11.6" fill="#09090b" />
          {/* Multi-coated optical sapphire glass */}
          <circle cx="32" cy="34" r="9.6" fill="url(#camLens)" />
          <circle cx="32" cy="34" r="5.2" fill="#020617" fillOpacity="0.65" />
          {/* Specular optical reflections */}
          <circle cx="28.2" cy="29.8" r="2.4" fill="#bae6fd" fillOpacity="0.72" />
          <circle cx="36" cy="37.8" r="1.4" fill="#c084fc" fillOpacity="0.68" />
        </svg>
      );

    case 'leaderboard':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <defs>
            <linearGradient id="lbBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="52%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#7c2d12" />
            </linearGradient>
            <linearGradient id="lbCup" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="65%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#lbBg)" />
          <circle cx="32" cy="28" r="20" fill="#fef08a" fillOpacity="0.14" />
          {/* Handles */}
          <path d="M18 18h-4c0 9 4 13 9 13" fill="none" stroke="url(#lbCup)" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M46 18h4c0 9-4 13-9 13" fill="none" stroke="url(#lbCup)" strokeWidth="3.2" strokeLinecap="round" />
          {/* Cup Body */}
          <path d="M18 15h28v11c0 8.5-6.2 14.5-14 14.5S18 34.5 18 26V15Z" fill="url(#lbCup)" />
          {/* Stem & Base */}
          <rect x="29" y="40" width="6" height="6.5" rx="1.5" fill="url(#lbCup)" />
          <rect x="21" y="46" width="22" height="5.5" rx="2.5" fill="#fef3c7" />
          {/* Star emblem */}
          <path d="M32 20.5l1.9 3.8 4.2.6-3 3 .7 4.2-3.8-2-3.8 2 .7-4.2-3-3 4.2-.6 1.9-3.8Z" fill="#b45309" />
        </svg>
      );
  }
});
