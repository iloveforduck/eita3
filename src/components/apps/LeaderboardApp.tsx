import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Crown,
  Flame,
  Gamepad2,
  Medal,
  RefreshCw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type { AppId } from '../../types/os';
import { PLATFORM_META } from '../../types/profile';
import {
  LEADERBOARD_GAMES,
  computeTier,
  fetchGlobalLeaderboard,
  loadLocalLeaderboard,
  rankEntries,
  type LeaderboardEntry,
  type LeaderboardGameId,
} from '../../utils/leaderboardStore';
import { PlatformAvatar } from '../os/PlatformAvatar';

const FA = new Intl.NumberFormat('fa-IR');

interface LeaderboardAppProps {
  onLaunchGame?: (id: AppId) => void;
}

export function LeaderboardApp({ onLaunchGame }: LeaderboardAppProps) {
  const [filter, setFilter] = useState<'all' | LeaderboardGameId>('all');
  const [tab, setTab] = useState<'ranking' | 'breakdown'>('ranking');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState<'server' | 'local'>('local');
  const [localState, setLocalState] = useState(() => loadLocalLeaderboard());

  const loadData = useCallback(
    async (quiet = false) => {
      if (quiet) setRefreshing(true);
      else setLoading(true);
      setLocalState(loadLocalLeaderboard());
      const res = await fetchGlobalLeaderboard(filter);
      setEntries(res.entries);
      setSource(res.source);
      setLoading(false);
      setRefreshing(false);
    },
    [filter]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    const onAward = () => {
      void loadData(true);
    };
    window.addEventListener('eitaaos:score-award', onAward);
    return () => window.removeEventListener('eitaaos:score-award', onAward);
  }, [loadData]);

  const ranked = useMemo(() => rankEntries(entries, filter), [entries, filter]);
  const myRanked = ranked.find((e) => e.isCurrentUser) || null;
  const top3 = ranked.slice(0, 3);
  const tier = useMemo(() => computeTier(localState.totalPoints), [localState.totalPoints]);

  const totalPlays = useMemo(
    () => Object.values(localState.games).reduce((acc, g) => acc + (g?.plays || 0), 0),
    [localState.games]
  );
  const totalWins = useMemo(
    () => Object.values(localState.games).reduce((acc, g) => acc + (g?.wins || 0), 0),
    [localState.games]
  );

  // Visual podium ordering: 2nd | 1st | 3rd
  const podiumSlots = [top3[1], top3[0], top3[2]];

  return (
    <div
      className="min-h-full text-white p-4 sm:p-6"
      style={{
        background:
          'radial-gradient(ellipse at top, rgba(251, 191, 36, 0.16), transparent 44%), radial-gradient(ellipse at bottom right, rgba(56, 189, 248, 0.12), transparent 50%), #050811',
      }}
    >
      <div className="max-w-4xl mx-auto space-y-5 pb-8 animate-calm-fade">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-[0_8px_24px_rgba(245,158,11,0.35)]">
              <Trophy className="w-6 h-6 stroke-[2.4]" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">لیدربرد قهرمانان</h2>
              <p className="text-xs text-white/55">
                مجموع امتیاز تمام بازی‌های آنلاین و آفلاین در یک جدول
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/12 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>بروزرسانی</span>
          </button>
        </div>

        {/* Personal Tier & Progress Hero Card */}
        <div
          className="rounded-[26px] border p-4 sm:p-5 space-y-3.5 overflow-hidden relative"
          style={{
            background: `linear-gradient(125deg, ${tier.color}38 0%, rgba(15, 23, 42, 0.88) 58%, ${tier.color}22 100%)`,
            borderColor: `${tier.color}66`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center border border-white/25 bg-black/25"
                style={{ color: tier.color }}
              >
                <Crown className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black">سطح {tier.label}</span>
                  {myRanked && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-white">
                      رتبه #{FA.format(myRanked.rank)}
                    </span>
                  )}
                </div>
                <div className="text-xs text-white/70 mt-0.5">
                  {source === 'server' ? 'همگام با جدول آنلاین' : 'ذخیره‌شده روی دستگاه'}
                </div>
              </div>
            </div>
            <div className="text-left">
              <div className="text-2xl sm:text-3xl font-black font-num text-amber-200 leading-none">
                {FA.format(localState.totalPoints)}
              </div>
              <div className="text-[11px] text-white/60 mt-1">امتیاز کل</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-white/75">
              <span>پیشرفت تا سطح بعدی</span>
              <span className="font-num font-bold">
                {tier.nextPoints ? `${FA.format(localState.totalPoints)} / ${FA.format(tier.nextPoints)}` : 'حداکثر سطح'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/35 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${tier.progress}%`, background: `linear-gradient(90deg, ${tier.color}, #fef08a)` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-black/25 border border-white/10 px-3 py-2 text-center">
              <div className="text-base font-black font-num">{FA.format(Object.keys(localState.games).length)}</div>
              <div className="text-[10px] text-white/60">بازی فعال</div>
            </div>
            <div className="rounded-xl bg-black/25 border border-white/10 px-3 py-2 text-center">
              <div className="text-base font-black font-num">{FA.format(totalPlays)}</div>
              <div className="text-[10px] text-white/60">دور بازی</div>
            </div>
            <div className="rounded-xl bg-black/25 border border-white/10 px-3 py-2 text-center">
              <div className="text-base font-black font-num text-emerald-300">{FA.format(totalWins)}</div>
              <div className="text-[10px] text-white/60">برد ثبت‌شده</div>
            </div>
          </div>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-white/[0.05] border border-white/10 w-fit">
          <button
            type="button"
            onClick={() => setTab('ranking')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
              tab === 'ranking' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-white/70 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>جدول رتبه‌بندی</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('breakdown')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
              tab === 'breakdown' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-white/70 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>امتیاز هر بازی</span>
          </button>
        </div>

        {tab === 'ranking' ? (
          <div className="space-y-5">
            {/* Game Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border transition-all ${
                  filter === 'all'
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-white/[0.05] text-white/70 border-white/10 hover:bg-white/[0.12]'
                }`}
              >
                مجموع کل بازی‌ها
              </button>
              {LEADERBOARD_GAMES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setFilter(g.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border transition-all ${
                    filter === g.id
                      ? 'bg-white text-slate-950 border-white'
                      : 'bg-white/[0.05] text-white/70 border-white/10 hover:bg-white/[0.12]'
                  }`}
                >
                  {g.shortLabel}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="py-14 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
              </div>
            ) : (
              <>
                {/* Top 3 Podium */}
                {top3.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-4">
                    {podiumSlots.map((player, slotIdx) => {
                      const rank = slotIdx === 1 ? 1 : slotIdx === 0 ? 2 : 3;
                      if (!player) return <div key={`empty-${rank}`} />;
                      const isFirst = rank === 1;
                      const isSecond = rank === 2;
                      const pedHeight = isFirst ? 'h-24 sm:h-28' : isSecond ? 'h-18 sm:h-20' : 'h-14 sm:h-16';
                      const pedColor = isFirst
                        ? 'from-amber-400/45 to-orange-500/20 border-amber-300/50'
                        : isSecond
                          ? 'from-slate-300/35 to-slate-500/15 border-slate-200/40'
                          : 'from-amber-700/40 to-amber-900/15 border-amber-600/40';
                      return (
                        <div key={player.id} className="flex flex-col items-center">
                          <div className="relative mb-2">
                            {isFirst && (
                              <Crown className="w-6 h-6 text-amber-300 absolute -top-5 left-1/2 -translate-x-1/2 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]" />
                            )}
                            <PlatformAvatar
                              name={player.name}
                              avatarUrl={player.avatarUrl}
                              avatarColor={player.avatarColor}
                              platform={player.platform}
                              size={isFirst ? 'lg' : 'md'}
                              shape="circle"
                              dotBorderClass="ring-[#050811]"
                            />
                          </div>
                          <div className="text-xs font-extrabold truncate max-w-[96px] sm:max-w-[130px] text-center">
                            {player.name}
                            {player.isCurrentUser ? ' (شما)' : ''}
                          </div>
                          <div className="text-[11px] font-num text-amber-300 font-bold mb-2">
                            {FA.format(player.displayPoints)} امتیاز
                          </div>
                          <div
                            className={`w-full ${pedHeight} rounded-t-2xl bg-gradient-to-b ${pedColor} border border-b-0 flex flex-col items-center justify-center`}
                          >
                            <span className="text-xl sm:text-2xl font-black font-num text-white/95">
                              {FA.format(rank)}
                            </span>
                            <span className="text-[10px] text-white/65">
                              {isFirst ? 'قهرمان' : isSecond ? 'نایب‌قهرمان' : 'سوم'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Full Ranking List */}
                <div className="rounded-[24px] bg-white/[0.04] border border-white/10 overflow-hidden divide-y divide-white/[0.07]">
                  {ranked.map((player) => {
                    const pTier = computeTier(player.totalPoints);
                    const pMeta = PLATFORM_META[player.platform];
                    const RankIcon = player.rank === 1 ? Crown : player.rank <= 3 ? Medal : Award;
                    return (
                      <div
                        key={player.id}
                        className={`px-3.5 sm:px-5 py-3 flex items-center gap-3 transition-colors ${
                          player.isCurrentUser
                            ? 'bg-amber-400/12 border-r-4 border-amber-400'
                            : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className="w-8 text-center shrink-0">
                          {player.rank <= 3 ? (
                            <RankIcon
                              className={`w-5 h-5 mx-auto ${
                                player.rank === 1
                                  ? 'text-amber-300'
                                  : player.rank === 2
                                    ? 'text-slate-200'
                                    : 'text-amber-600'
                              }`}
                            />
                          ) : (
                            <span className="text-xs font-num font-bold text-white/55">
                              #{FA.format(player.rank)}
                            </span>
                          )}
                        </div>
                        <PlatformAvatar
                          name={player.name}
                          avatarUrl={player.avatarUrl}
                          avatarColor={player.avatarColor}
                          platform={player.platform}
                          size="sm"
                          shape="circle"
                          dotBorderClass="ring-[#0b1020]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold truncate">
                              {player.name}
                            </span>
                            {player.isCurrentUser && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-200">
                                شما
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-white/50 flex items-center gap-1.5 mt-0.5">
                            <span>{pMeta.name}</span>
                            <span aria-hidden="true">·</span>
                            <span style={{ color: pTier.color }}>سطح {pTier.label}</span>
                          </div>
                        </div>
                        <div className="text-left shrink-0">
                          <div className="text-sm sm:text-base font-black font-num text-amber-200">
                            {FA.format(player.displayPoints)}
                          </div>
                          <div className="text-[10px] text-white/45">امتیاز</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : (
          /* Per-Game Personal Score Breakdown */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {LEADERBOARD_GAMES.map((game) => {
              const stat = localState.games[game.id];
              const pct =
                localState.totalPoints > 0 && stat
                  ? Math.round((stat.points / localState.totalPoints) * 100)
                  : 0;
              return (
                <div
                  key={game.id}
                  className="rounded-[22px] bg-white/[0.045] border border-white/10 hover:border-white/22 p-4 space-y-3 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ background: game.accent, boxShadow: `0 0 12px ${game.accent}` }}
                      />
                      <span className="text-sm font-extrabold">{game.label}</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/75">
                      {game.category === 'online' ? 'آنلاین' : game.category === 'party' ? 'دورهمی' : 'آفلاین'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-black/25 p-2">
                      <div className="text-sm font-black font-num text-amber-200">
                        {FA.format(stat?.points || 0)}
                      </div>
                      <div className="text-[10px] text-white/50">امتیاز لیدربرد</div>
                    </div>
                    <div className="rounded-xl bg-black/25 p-2">
                      <div className="text-sm font-black font-num text-sky-200">
                        {FA.format(stat?.best || 0)}
                      </div>
                      <div className="text-[10px] text-white/50">بهترین رکورد</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-white/55">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3 h-3 text-amber-400" />
                      {FA.format(stat?.plays || 0)} بازی
                    </span>
                    <span className="font-num">{FA.format(pct)}٪ از کل</span>
                  </div>

                  {onLaunchGame && (
                    <button
                      type="button"
                      onClick={() => onLaunchGame(game.id)}
                      className="w-full py-2 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>بازی و کسب امتیاز</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Helpful Tip */}
        <div className="rounded-2xl bg-sky-500/10 border border-sky-400/20 px-4 py-3 flex items-center gap-2.5 text-xs text-sky-100/85">
          <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
          <span>
            با هر دور بازی در هگستریس، تتریس، ۲۰۴۸، برج، آجرشکن، نگارنو، دوز، کوییز یا جاسوس آنلاین امتیاز شما خودکار به این جدول اضافه می‌شود.
          </span>
        </div>
      </div>
    </div>
  );
}
