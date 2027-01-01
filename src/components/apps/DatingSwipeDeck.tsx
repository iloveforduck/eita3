import { useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  GraduationCap,
  Heart,
  MapPin,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { DatingProfile } from '../../data/datingData';
import { computeMatchCompatibility } from '../../utils/datingMatch';

interface DatingSwipeDeckProps {
  users: DatingProfile[];
  myProfile: DatingProfile;
  goalLabel: Record<string, string>;
  onLike: (user: DatingProfile, superLike?: boolean) => void;
  onPass: (user: DatingProfile) => void;
  onOpenDetail: (user: DatingProfile) => void;
}

export function DatingSwipeDeck({
  users,
  myProfile,
  goalLabel,
  onLike,
  onPass,
  onOpenDetail,
}: DatingSwipeDeckProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [history, setHistory] = useState<Array<{ id: string; action: 'pass' | 'like' | 'super' }>>([]);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [flying, setFlying] = useState<'left' | 'right' | 'up' | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const deck = useMemo(
    () =>
      users
        .filter((u) => !dismissedIds.includes(u.id))
        .map((u) => ({ user: u, compat: computeMatchCompatibility(myProfile, u) }))
        .sort((a, b) => b.compat.score - a.compat.score),
    [users, dismissedIds, myProfile]
  );

  const current = deck[0];
  const next = deck[1];

  const triggerAction = (action: 'pass' | 'like' | 'super') => {
    if (!current || flying) return;
    setFlying(action === 'pass' ? 'left' : action === 'super' ? 'up' : 'right');
    const targetUser = current.user;
    window.setTimeout(() => {
      setDismissedIds((prev) => [...prev, targetUser.id]);
      setHistory((prev) => [...prev, { id: targetUser.id, action }]);
      setDrag({ x: 0, y: 0, active: false });
      setFlying(null);
      if (action === 'pass') onPass(targetUser);
      else onLike(targetUser, action === 'super');
    }, 240);
  };

  const handleUndo = () => {
    const last = history[history.length - 1];
    if (!last || flying) return;
    setHistory((prev) => prev.slice(0, -1));
    setDismissedIds((prev) => prev.filter((id) => id !== last.id));
  };

  if (!current) {
    return (
      <div className="rounded-[30px] bg-white/[0.04] border border-white/12 p-8 text-center space-y-4 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-rose-500/25 to-fuchsia-500/20 border border-rose-400/30 flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8 text-rose-300" />
        </div>
        <div>
          <h3 className="text-lg font-black text-white">همه پروفایل‌ها را دیدید!</h3>
          <p className="text-xs text-white/60 mt-1">
            می‌توانید فیلترها را تغییر دهید یا کارت‌ها را دوباره مرور کنید.
          </p>
        </div>
        {dismissedIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setDismissedIds([]);
              setHistory([]);
            }}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold text-xs inline-flex items-center gap-1.5 hover:opacity-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>شروع دوباره کارت‌ها</span>
          </button>
        )}
      </div>
    );
  }

  const rotateDeg = drag.x * 0.045;
  const tx = flying === 'left' ? -460 : flying === 'right' ? 460 : drag.x;
  const ty = flying === 'up' ? -480 : drag.y;
  const rot = flying === 'left' ? -22 : flying === 'right' ? 22 : rotateDeg;
  const likeOpacity = flying === 'right' ? 1 : Math.max(0, Math.min(1, drag.x / 95));
  const passOpacity = flying === 'left' ? 1 : Math.max(0, Math.min(1, -drag.x / 95));
  const superOpacity = flying === 'up' ? 1 : Math.max(0, Math.min(1, -drag.y / 95));

  return (
    <div className="max-w-md mx-auto space-y-3.5">
      <div className="relative h-[365px] sm:h-[385px] select-none touch-none">
        {/* Stacked Background Card */}
        {next && (
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[32px] border border-white/12 bg-slate-900/90 overflow-hidden scale-[0.94] translate-y-3 opacity-70"
          >
            <div
              className="absolute inset-0 opacity-45"
              style={{
                background: `radial-gradient(circle at 30% 25%, ${next.user.avatarColor}, #090d16 72%)`,
              }}
            />
          </div>
        )}

        {/* Active Draggable Card */}
        <div
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            startRef.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrag({ x: 0, y: 0, active: true });
          }}
          onPointerMove={(e) => {
            if (!startRef.current) return;
            setDrag({
              x: e.clientX - startRef.current.x,
              y: e.clientY - startRef.current.y,
              active: true,
            });
          }}
          onPointerUp={() => {
            if (!startRef.current) return;
            startRef.current = null;
            if (drag.x > 105) {
              triggerAction('like');
            } else if (drag.x < -105) {
              triggerAction('pass');
            } else if (drag.y < -110) {
              triggerAction('super');
            } else {
              setDrag({ x: 0, y: 0, active: false });
            }
          }}
          onPointerCancel={() => {
            startRef.current = null;
            setDrag({ x: 0, y: 0, active: false });
          }}
          style={{
            transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`,
            transition: drag.active ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="absolute inset-0 rounded-[32px] border border-white/20 bg-slate-950 overflow-hidden shadow-[0_24px_65px_rgba(0,0,0,0.58)] cursor-grab active:cursor-grabbing flex flex-col justify-between p-5"
        >
          {/* Ambient Portrait Gradient Backdrop */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 28%, ${current.user.avatarColor}dd 0%, ${current.user.avatarColor}44 38%, #070b14 82%)`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-black/25" />

          {/* LIKE / PASS / SUPER Stamps */}
          <div
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute top-10 left-6 z-30 -rotate-12 px-4 py-1.5 rounded-xl border-4 border-emerald-400 text-emerald-300 font-black text-2xl tracking-wider bg-emerald-950/40"
          >
            لایک
          </div>
          <div
            style={{ opacity: passOpacity }}
            className="pointer-events-none absolute top-10 right-6 z-30 rotate-12 px-4 py-1.5 rounded-xl border-4 border-rose-400 text-rose-300 font-black text-2xl tracking-wider bg-rose-950/40"
          >
            بعدی
          </div>
          <div
            style={{ opacity: superOpacity }}
            className="pointer-events-none absolute bottom-32 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-xl border-4 border-sky-400 text-sky-200 font-black text-xl tracking-wider bg-sky-950/50"
          >
            سوپر لایک
          </div>

          {/* Top Bar: Online Status & Compatibility Score */}
          <div className="relative z-20 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white">
              <span
                className={`w-2 h-2 rounded-full ${
                  current.user.status === 'searching'
                    ? 'bg-emerald-400 animate-pulse'
                    : current.user.status === 'online'
                      ? 'bg-sky-400'
                      : 'bg-amber-400'
                }`}
              />
              <span>
                {current.user.status === 'searching'
                  ? 'در حال جستجو'
                  : current.user.status === 'online'
                    ? 'آنلاین'
                    : 'مشغول'}
              </span>
            </div>

            <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-l from-rose-500/85 to-fuchsia-500/85 border border-white/25 text-[11px] font-black text-white shadow-lg">
              <Sparkles className="w-3 h-3" />
              <span className="font-num">{current.compat.score}٪ {current.compat.label}</span>
            </div>
          </div>

          {/* Centered Big Monogram Avatar */}
          <div className="relative z-10 flex-1 flex items-center justify-center">
            <div
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-[32px] flex items-center justify-center text-4xl sm:text-5xl font-black text-white shadow-[0_20px_50px_rgba(0,0,0,0.45)] ring-2 ring-white/30"
              style={{
                background: `linear-gradient(145deg, ${current.user.avatarColor}, rgba(15,23,42,0.85))`,
              }}
            >
              {current.user.avatarEmoji || current.user.name.slice(0, 1)}
            </div>
          </div>

          {/* Bottom Profile Info */}
          <div className="relative z-20 space-y-2.5 text-right">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-2xl font-black text-white truncate">
                    {current.user.name}
                  </h3>
                  <span className="text-xl font-num font-light text-white/85">
                    {current.user.age}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-white/75 mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-300" />
                    {current.user.city}
                  </span>
                  {current.user.job && (
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-sky-300" />
                      {current.user.job}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
                    {current.user.education}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenDetail(current.user)}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-[11px] font-bold text-white shrink-0 border border-white/20"
              >
                جزئیات
              </button>
            </div>

            {current.user.bio && (
              <p className="text-xs text-white/80 line-clamp-2 leading-relaxed">
                {current.user.bio}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/35 text-[10px] font-bold text-amber-200">
                {goalLabel[current.user.goal] || current.user.goal}
              </span>
              {current.compat.sharedInterests.slice(0, 2).map((tag) => (
                <span
                  key={`shared-${tag}`}
                  className="px-2.5 py-1 rounded-full bg-emerald-400/22 border border-emerald-300/40 text-[10px] font-bold text-emerald-100"
                >
                  مشترک: {tag}
                </span>
              ))}
              {current.user.interests
                .filter((i) => !current.compat.sharedInterests.includes(i))
                .slice(0, 2)
                .map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full bg-white/10 text-[10px] text-white/80"
                  >
                    {tag}
                  </span>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Action Control Dock */}
      <div className="flex items-center justify-center gap-3.5">
        <button
          type="button"
          onClick={handleUndo}
          disabled={history.length === 0}
          aria-label="بازگشت به کارت قبلی"
          title="برگشت به قبلی"
          className="w-11 h-11 rounded-full bg-white/[0.07] hover:bg-white/[0.15] border border-white/15 text-amber-300 flex items-center justify-center disabled:opacity-30 transition-all active:scale-90"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => triggerAction('pass')}
          aria-label="عبور"
          className="w-14 h-14 rounded-full bg-rose-500/18 hover:bg-rose-500 border border-rose-400/40 text-rose-300 hover:text-white flex items-center justify-center shadow-lg transition-all active:scale-90"
        >
          <X className="w-7 h-7 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={() => triggerAction('super')}
          aria-label="سوپر لایک"
          className="w-12 h-12 rounded-full bg-sky-500/20 hover:bg-sky-500 border border-sky-400/45 text-sky-300 hover:text-white flex items-center justify-center shadow-lg transition-all active:scale-90"
        >
          <Star className="w-5 h-5 fill-current" />
        </button>
        <button
          type="button"
          onClick={() => triggerAction('like')}
          aria-label="لایک و ارسال درخواست"
          className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-slate-950 flex items-center justify-center shadow-[0_10px_28px_rgba(16,185,129,0.4)] transition-all active:scale-90"
        >
          <Heart className="w-7 h-7 fill-current" />
        </button>
      </div>
      <div className="text-center text-[11px] text-white/45 font-num">
        {deck.length} پروفایل آماده · کارت را به راست، چپ یا بالا بکشید
      </div>
    </div>
  );
}
