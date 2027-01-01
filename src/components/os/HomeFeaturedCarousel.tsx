import { useEffect, useState, type PointerEvent } from 'react';
import { Heart, Play, ShieldAlert, Sparkles } from 'lucide-react';
import { GENERATED_ASSETS } from '../../data/assets';
import xAnimeLogo from '../../../x-anime-logo.webp';
import type { AppId } from '../../types/os';

interface SlideDef {
  id: 'spy' | 'anime' | 'dating';
  appId: AppId;
  badge: string;
  title: string;
  subtitle: string;
  accentClass: string;
}

interface HomeFeaturedCarouselProps {
  spyBadge: string;
  onOpenApp: (id: AppId, el?: HTMLElement | null) => void;
  onPreloadApp?: (id: AppId) => void;
  onPointerEnter?: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (e: PointerEvent<HTMLElement>) => void;
  onPointerMove?: (e: PointerEvent<HTMLElement>) => void;
}

const SLIDE_INTERVAL_MS = 3000;

export function HomeFeaturedCarousel({
  spyBadge,
  onOpenApp,
  onPreloadApp,
  onPointerEnter,
  onPointerLeave,
  onPointerMove,
}: HomeFeaturedCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides: SlideDef[] = [
    {
      id: 'spy',
      appId: 'spy',
      badge: spyBadge,
      title: 'بازی جاسوس آنلاین',
      subtitle: 'ورود سریع به لابی چندنفره',
      accentClass: 'text-amber-300',
    },
    {
      id: 'anime',
      appId: 'anime',
      badge: 'ویترین کامل · زیرنویس فارسی',
      title: 'دنیای انیمه و پخش آنلاین',
      subtitle: 'دسته‌بندی کامل و مینی‌پلیر شناور',
      accentClass: 'text-sky-300',
    },
    {
      id: 'dating',
      appId: 'dating',
      badge: 'همخوانی هوشمند · چت زنده',
      title: 'دوست‌یابی و همصحبتی',
      subtitle: 'کارت‌های کشیدنی و پیدا کردن هم‌سلیقه',
      accentClass: 'text-rose-200',
    },
  ];

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const active = slides[index] || slides[0];

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`باز کردن ${active.title}`}
      onClick={(e) => onOpenApp(active.appId, e.currentTarget)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenApp(active.appId, e.currentTarget);
        }
      }}
      onPointerEnter={(e) => {
        setPaused(true);
        onPointerEnter?.(e);
        onPreloadApp?.(active.appId);
      }}
      onPointerLeave={(e) => {
        setPaused(false);
        onPointerLeave?.(e);
      }}
      onPointerMove={onPointerMove}
      className="col-span-2 lg:col-span-4 relative rounded-[24px] sm:rounded-[26px] overflow-hidden liquid-specular glass-widget-contain border border-white/35 p-3.5 sm:p-5 text-white text-right flex flex-col justify-end min-h-[104px] sm:min-h-[146px] hover:scale-[1.015] active:scale-[0.985] transition-transform duration-200 shadow-[0_18px_44px_rgba(2,10,28,0.42)] cursor-pointer select-none"
    >
      {/* Slide 0: Spy Online */}
      <div
        aria-hidden={active.id !== 'spy'}
        className={`absolute inset-0 transition-all duration-700 ${
          active.id === 'spy' ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
        }`}
      >
        <img
          src={GENERATED_ASSETS.spyKeyArt}
          alt="بازی جاسوس آنلاین"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/38 to-transparent" />
      </div>

      {/* Slide 1: Anime Showcase Promo */}
      <div
        aria-hidden={active.id !== 'anime'}
        className={`absolute inset-0 transition-all duration-700 ${
          active.id === 'anime' ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
        }`}
      >
        <img
          src={GENERATED_ASSETS.animeLantern}
          alt="دنیای انیمه"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-indigo-950/42 to-slate-950/20" />
        <img
          src={xAnimeLogo}
          alt=""
          draggable={false}
          className="absolute bottom-3 left-3 w-[68px] sm:w-[86px] h-auto object-contain opacity-95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] pointer-events-none"
        />
      </div>

      {/* Slide 2: Dating Promo */}
      <div
        aria-hidden={active.id !== 'dating'}
        className={`absolute inset-0 transition-all duration-700 ${
          active.id === 'dating' ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
        }`}
        style={{
          background:
            'radial-gradient(circle at 22% 28%, rgba(244, 63, 94, 0.72), transparent 52%), radial-gradient(circle at 78% 22%, rgba(192, 132, 252, 0.65), transparent 48%), linear-gradient(135deg, #2e1065 0%, #831843 52%, #0f172a 100%)',
        }}
      >
        {/* Decorative floating mini-card silhouettes */}
        <div
          aria-hidden="true"
          className="absolute left-5 sm:left-7 top-4 w-12 h-16 sm:w-14 sm:h-18 rounded-2xl bg-white/14 border border-white/25 backdrop-blur-md -rotate-12 flex items-center justify-center shadow-lg"
        >
          <Heart className="w-6 h-6 text-rose-200 fill-rose-300/80" />
        </div>
        <div
          aria-hidden="true"
          className="absolute left-14 sm:left-16 top-6 w-11 h-14 sm:w-12 sm:h-16 rounded-2xl bg-white/18 border border-white/30 backdrop-blur-md rotate-12 flex items-center justify-center shadow-lg"
        >
          <Sparkles className="w-5 h-5 text-amber-200" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/88 via-slate-950/20 to-transparent" />
      </div>

      {/* Indicator Bars (Top-Left, clickable to jump to any slide) */}
      <div
        className="absolute top-3 left-3 z-20 flex items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            aria-label={`نمایش اسلاید ${s.title}`}
            onClick={() => setIndex(idx)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === index
                ? 'w-6 bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]'
                : 'w-2 bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>

      {/* Active Slide Copy */}
      <div className="relative z-10 space-y-0.5 sm:space-y-1">
        <div className={`inline-flex items-center gap-1.5 text-[11px] font-semibold glass-text ${active.accentClass}`}>
          {active.id === 'spy' && <ShieldAlert className="w-3.5 h-3.5" />}
          {active.id === 'anime' && <Play className="w-3.5 h-3.5 fill-current" />}
          {active.id === 'dating' && <Heart className="w-3.5 h-3.5 fill-current" />}
          <span>{active.badge}</span>
        </div>
        <div className="text-base sm:text-lg font-extrabold glass-text leading-tight">
          {active.title}
        </div>
        <div className="hidden sm:block text-[11px] text-white/75 glass-text">
          {active.subtitle}
        </div>
      </div>
    </div>
  );
}
