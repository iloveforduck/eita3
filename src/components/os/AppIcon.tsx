import { memo, useRef } from 'react';
import { Minus } from 'lucide-react';
import { IosAppGlyph } from './IosGlyphs';
import type { AppId } from '../../types/os';

export interface AppMeta {
  id: AppId;
  name: string;
  category: 'tools' | 'games' | 'content' | 'system';
  keywords: string;
}

export const OS_APPS: AppMeta[] = [
  { id: 'aichat', name: 'چت هوشمند', category: 'tools', keywords: 'ai chatbot هوش مصنوعی چت بات دستیار' },
  { id: 'dating', name: 'دوستیابی', category: 'content', keywords: 'dating chat دوستیابی همصحبت چت آشنایی' },
  { id: 'spy', name: 'جاسوس آنلاین', category: 'games', keywords: 'spy جاسوس ویس چت آنلاین مافیا' },
  { id: 'quiz', name: 'کوییز چالش', category: 'games', keywords: 'quiz کوییز چالش اطلاعات عمومی مسابقه' },
  { id: 'negareno', name: 'نگارنو گیمز', category: 'games', keywords: 'negareno وردل پانتومیم اسم فامیل سودوکو مین روب فال حافظ' },
  { id: 'games', name: 'بازی‌ها', category: 'games', keywords: 'games بازی آرکید سرگرمی' },
  { id: 'leaderboard', name: 'لیدربرد', category: 'games', keywords: 'leaderboard لیدربرد امتیاز رتبه‌بندی رکورد جدول قهرمانان' },
  { id: 'music', name: 'موزیک', category: 'content', keywords: 'music موزیک آهنگ آهنگیفای صدا لوفای' },
  { id: 'anime', name: 'انیمه', category: 'content', keywords: 'anime انیمه فیلم سریال کارتون' },
  { id: 'weather', name: 'آب و هوا', category: 'tools', keywords: 'weather هوا باران تهران دما' },
  { id: 'markets', name: 'بازار ارز', category: 'tools', keywords: 'markets دلار طلا سکه ارز رمزارز بیتکوین' },
  { id: 'xo', name: 'دوز آنلاین', category: 'games', keywords: 'xo دوز دوئل تیک‌تک‌تو آنلاین' },
  { id: 'hextris', name: 'هگستریس', category: 'games', keywords: 'hextris شش ضلعی پازل github web games' },
  { id: 'tetris', name: 'تتریس پرو', category: 'games', keywords: 'tetris تتریس آجر پازل github' },
  { id: 'tower', name: 'برج تعادل', category: 'games', keywords: 'tower stack برج تعادل سه بعدی' },
  { id: 'breakout', name: 'آجرشکن', category: 'games', keywords: 'breakout آجرشکن توپ' },
  { id: 'puzzle2048', name: '۲۰۴۸', category: 'games', keywords: '2048 پازل فکری' },
  { id: 'clock', name: 'ساعت و تایمر', category: 'tools', keywords: 'clock timer stopwatch ساعت تایمر کرنومتر' },
  { id: 'calculator', name: 'ماشین‌حساب', category: 'tools', keywords: 'calc ماشین حساب عدد' },
  { id: 'notes', name: 'یادداشت‌ها', category: 'tools', keywords: 'notes یادداشت متن' },
  { id: 'camera', name: 'دوربین', category: 'tools', keywords: 'camera دوربین عکس سلفی فیلتر کارتون حیوانات ویدیو رنگ' },
  { id: 'settings', name: 'تنظیمات', category: 'system', keywords: 'settings تنظیمات پوسته والپیپر شیشه‌ای مدیریت برنامه' },
];

export const AppIconButton = memo(function AppIconButton({
  app,
  displayName,
  onOpen,
  onPreload,
  hideLabel = false,
  size = 'md',
  staggerIndex = 0,
  isActive = false,
  editMode = false,
  isDragging = false,
  isDropTarget = false,
  onLongPress,
  onRemoveFromHome,
  onDragPointerDown,
}: {
  app: AppMeta;
  displayName?: string;
  onOpen: (id: AppId, el?: HTMLElement | null) => void;
  onPreload?: (id: AppId) => void;
  hideLabel?: boolean;
  size?: 'sm' | 'md';
  staggerIndex?: number;
  isActive?: boolean;
  editMode?: boolean;
  isDragging?: boolean;
  isDropTarget?: boolean;
  onLongPress?: () => void;
  onRemoveFromHome?: (id: AppId) => void;
  onDragPointerDown?: (id: AppId, e: React.PointerEvent<HTMLButtonElement>) => void;
}) {
  const label = displayName || app.name;
  const pressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  return (
    <div
      data-app-slot={app.id}
      className={`relative flex flex-col items-center transition-transform duration-200 ${
        isDragging ? 'scale-110 opacity-75 z-30' : ''
      } ${isDropTarget ? 'scale-105 ring-2 ring-sky-300/80 rounded-2xl bg-sky-400/15' : ''}`}
    >
      <button
        onPointerDown={(e) => {
          onPreload?.(app.id);
          longPressedRef.current = false;
          startPosRef.current = { x: e.clientX, y: e.clientY };
          if (editMode) {
            onDragPointerDown?.(app.id, e);
            return;
          }
          if (onLongPress && e.button === 0) {
            clearPressTimer();
            pressTimerRef.current = window.setTimeout(() => {
              pressTimerRef.current = null;
              longPressedRef.current = true;
              onLongPress();
            }, 460);
          }
        }}
        onPointerMove={(e) => {
          if (pressTimerRef.current !== null && startPosRef.current) {
            const dist = Math.hypot(e.clientX - startPosRef.current.x, e.clientY - startPosRef.current.y);
            if (dist > 10) clearPressTimer();
          }
        }}
        onPointerUp={clearPressTimer}
        onPointerCancel={clearPressTimer}
        onPointerLeave={clearPressTimer}
        onContextMenu={(e) => {
          if (onLongPress) {
            e.preventDefault();
          }
        }}
        onClick={(e) => {
          if (longPressedRef.current || editMode) {
            e.preventDefault();
            longPressedRef.current = false;
            return;
          }
          onOpen(app.id, e.currentTarget);
        }}
        onPointerEnter={onPreload ? () => onPreload(app.id) : undefined}
        onFocus={onPreload ? () => onPreload(app.id) : undefined}
        aria-label={editMode ? `جابه‌جایی ${label}` : `باز کردن برنامه ${label}`}
        style={{
          animationDelay: editMode
            ? `${(staggerIndex % 5) * 45}ms`
            : `${Math.min(staggerIndex, 19) * 22}ms`,
        }}
        className={`group flex flex-col items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-2xl p-1 relative ${
          editMode ? 'animate-icon-jiggle cursor-grab active:cursor-grabbing touch-none' : 'animate-icon-enter'
        } ${
          hideLabel && !editMode
            ? 'transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2 hover:scale-[1.14] active:scale-95'
            : ''
        }`}
      >
        <div
          className={`relative overflow-hidden liquid-icon-ring ${
            size === 'sm'
              ? 'w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-[15px]'
              : 'w-14 h-14 sm:w-[66px] sm:h-[66px] rounded-[19px]'
          } shadow-[0_12px_28px_rgba(0,0,0,0.36),0_2px_6px_rgba(0,0,0,0.22)] ring-1 ring-white/25 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hideLabel || editMode ? '' : 'group-hover:scale-[1.08] group-hover:-translate-y-0.5 group-active:scale-92'
          }`}
        >
          <IosAppGlyph id={app.id} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/26 via-transparent to-black/15"
          />
          {!editMode && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-y-4 -left-10 w-8 bg-white/32 blur-sm rotate-12 translate-x-0 group-hover:translate-x-28 transition-transform duration-500 ease-out"
            />
          )}
        </div>
        {!hideLabel ? (
          <span className="text-[11px] sm:text-xs font-medium text-white drop-shadow-[0_1px_5px_rgba(0,0,0,0.88)] whitespace-nowrap max-w-[78px] truncate">
            {label}
          </span>
        ) : (
          !editMode && (
            <span
              aria-hidden="true"
              className="hidden sm:block pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 translate-y-1 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-950/88 backdrop-blur-md text-[11px] font-medium text-white border border-white/20 shadow-lg z-30"
            >
              {label}
            </span>
          )
        )}
        {isActive && !editMode && (
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)] absolute left-1/2 -translate-x-1/2 ${
              hideLabel ? '-bottom-1' : '-bottom-1.5'
            }`}
          />
        )}
      </button>

      {/* iOS Edit Mode remove badge (hides from Home, always restorable in Settings) */}
      {editMode && onRemoveFromHome && app.id !== 'settings' && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemoveFromHome(app.id);
          }}
          aria-label={`پنهان کردن ${label}`}
          className="absolute -top-0.5 right-0.5 z-20 w-5 h-5 rounded-full bg-slate-200/95 text-slate-900 shadow-md border border-black/15 flex items-center justify-center hover:bg-rose-500 hover:text-white transition-colors"
        >
          <Minus className="w-3 h-3 stroke-[3]" />
        </button>
      )}
    </div>
  );
});
