import { apiUrl } from './api';
import { loadUserProfile } from './profileStore';
import type { MessengerPlatform } from '../types/profile';

export type LeaderboardGameId =
  | 'spy'
  | 'quiz'
  | 'xo'
  | 'hextris'
  | 'tetris'
  | 'tower'
  | 'breakout'
  | 'puzzle2048'
  | 'negareno';

export interface GameScoreMeta {
  id: LeaderboardGameId;
  label: string;
  shortLabel: string;
  category: 'online' | 'arcade' | 'party';
  accent: string;
  bestKey?: string;
}

export const LEADERBOARD_GAMES: GameScoreMeta[] = [
  { id: 'spy', label: 'جاسوس آنلاین', shortLabel: 'جاسوس', category: 'online', accent: '#f59e0b' },
  { id: 'quiz', label: 'کوییز چالش', shortLabel: 'کوییز', category: 'online', accent: '#a855f7' },
  { id: 'xo', label: 'دوز آنلاین', shortLabel: 'دوز', category: 'online', accent: '#06b6d4' },
  { id: 'hextris', label: 'هگستریس', shortLabel: 'هگستریس', category: 'arcade', accent: '#38bdf8', bestKey: 'eitaaos_hextris_best' },
  { id: 'tetris', label: 'تتریس پرو', shortLabel: 'تتریس', category: 'arcade', accent: '#c084fc', bestKey: 'eitaaos_tetris_best' },
  { id: 'tower', label: 'برج تعادل', shortLabel: 'برج', category: 'arcade', accent: '#fbbf24', bestKey: 'eitaaos_tower_best' },
  { id: 'breakout', label: 'آجرشکن', shortLabel: 'آجرشکن', category: 'arcade', accent: '#10b981', bestKey: 'eitaaos_breakout_best' },
  { id: 'puzzle2048', label: 'پازل ۲۰۴۸', shortLabel: '۲۰۴۸', category: 'arcade', accent: '#fb923c', bestKey: 'eitaaos_2048_best' },
  { id: 'negareno', label: 'نگارنو گیمز', shortLabel: 'نگارنو', category: 'party', accent: '#14b8a6' },
];

export interface PlayerGameStat {
  best: number;
  points: number;
  plays: number;
  wins: number;
  lastPlayedAt: number;
}

export interface LocalLeaderboardState {
  playerId: string;
  games: Partial<Record<LeaderboardGameId, PlayerGameStat>>;
  totalPoints: number;
  updatedAt: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  handle?: string;
  platform: MessengerPlatform;
  avatarColor: string;
  avatarUrl?: string;
  totalPoints: number;
  games: Partial<Record<LeaderboardGameId, { best: number; points: number; plays: number; wins: number }>>;
  updatedAt: number;
  isCurrentUser?: boolean;
}

export interface TierInfo {
  id: string;
  label: string;
  minPoints: number;
  nextPoints: number | null;
  progress: number;
  color: string;
  bgClass: string;
}

const STORAGE_KEY = 'eitaaos_leaderboard_v1';
const PLAYER_ID_KEY = 'eitaaos_leaderboard_pid_v1';

export const TIERS: Array<{ id: string; label: string; min: number; color: string; bgClass: string }> = [
  { id: 'bronze', label: 'برنزی', min: 0, color: '#cd7f32', bgClass: 'from-amber-700/30 to-amber-900/20 border-amber-600/35' },
  { id: 'silver', label: 'نقره‌ای', min: 300, color: '#cbd5e1', bgClass: 'from-slate-300/25 to-slate-500/15 border-slate-300/35' },
  { id: 'gold', label: 'طلایی', min: 900, color: '#fbbf24', bgClass: 'from-amber-400/28 to-yellow-600/15 border-amber-400/40' },
  { id: 'platinum', label: 'پلاتینیوم', min: 2000, color: '#38bdf8', bgClass: 'from-sky-400/28 to-cyan-500/15 border-sky-400/40' },
  { id: 'diamond', label: 'الماس', min: 4000, color: '#c084fc', bgClass: 'from-purple-400/28 to-fuchsia-500/15 border-purple-400/40' },
  { id: 'legend', label: 'افسانه‌ای', min: 8000, color: '#fb7185', bgClass: 'from-rose-400/30 to-amber-400/20 border-rose-400/45' },
];

export function computeTier(totalPoints: number): TierInfo {
  const safe = Math.max(0, Math.floor(totalPoints || 0));
  let idx = 0;
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (safe >= TIERS[i].min) {
      idx = i;
      break;
    }
  }
  const current = TIERS[idx];
  const next = TIERS[idx + 1] ?? null;
  const progress = next
    ? Math.max(0, Math.min(100, Math.round(((safe - current.min) / (next.min - current.min)) * 100)))
    : 100;
  return {
    id: current.id,
    label: current.label,
    minPoints: current.min,
    nextPoints: next ? next.min : null,
    progress,
    color: current.color,
    bgClass: current.bgClass,
  };
}

/**
 * Pure formula converting raw game score into unified OS leaderboard points.
 * Balanced so arcade games, online matches, and party games all reward meaningfully.
 */
export function calculateAwardPoints(
  gameId: LeaderboardGameId,
  rawScore: number,
  won?: boolean
): number {
  const s = Math.max(0, Math.floor(Number(rawScore) || 0));
  switch (gameId) {
    case 'spy':
      return won ? Math.max(120, Math.min(260, 120 + Math.round(s * 0.5))) : Math.max(35, Math.min(90, 35 + Math.round(s * 0.25)));
    case 'quiz':
      return Math.max(won ? 90 : 30, Math.min(350, Math.round(s * 0.22) + (won ? 75 : 20)));
    case 'xo':
      return won === true ? 85 : won === false ? 20 : 45;
    case 'puzzle2048':
      return Math.max(10, Math.min(320, Math.round(s / 18)));
    case 'tetris':
      return Math.max(10, Math.min(320, Math.round(s / 12)));
    case 'hextris':
      return Math.max(10, Math.min(320, Math.round(s / 10)));
    case 'breakout':
      return Math.max(10, Math.min(300, Math.round(s / 8)));
    case 'tower':
      return Math.max(10, Math.min(260, s * 6));
    case 'negareno':
      return Math.max(won ? 60 : 25, Math.min(220, s > 0 ? Math.round(s) : won ? 75 : 30));
    default:
      return 25;
  }
}

export function sumTotalPoints(games: Partial<Record<LeaderboardGameId, { points: number }>>): number {
  let total = 0;
  for (const g of Object.values(games)) {
    if (g && Number.isFinite(g.points)) total += Math.max(0, Math.floor(g.points));
  }
  return total;
}

export function applyScoreToState(
  prev: LocalLeaderboardState,
  gameId: LeaderboardGameId,
  rawScore: number,
  options: { won?: boolean; pointsOverride?: number; now?: number } = {}
): { next: LocalLeaderboardState; awarded: number; isNewBest: boolean } {
  const now = options.now ?? Date.now();
  const safeScore = Math.max(0, Math.floor(Number(rawScore) || 0));
  const awarded =
    typeof options.pointsOverride === 'number' && options.pointsOverride > 0
      ? Math.round(options.pointsOverride)
      : calculateAwardPoints(gameId, safeScore, options.won);

  const existing = prev.games[gameId] || { best: 0, points: 0, plays: 0, wins: 0, lastPlayedAt: 0 };
  const isNewBest = safeScore > existing.best;
  const updatedStat: PlayerGameStat = {
    best: Math.max(existing.best, safeScore),
    points: existing.points + awarded,
    plays: existing.plays + 1,
    wins: existing.wins + (options.won ? 1 : 0),
    lastPlayedAt: now,
  };
  const nextGames = { ...prev.games, [gameId]: updatedStat };
  const next: LocalLeaderboardState = {
    playerId: prev.playerId,
    games: nextGames,
    totalPoints: sumTotalPoints(nextGames),
    updatedAt: now,
  };
  return { next, awarded, isNewBest };
}

function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(PLAYER_ID_KEY, generated);
    return generated;
  } catch {
    return `p_${Date.now().toString(36)}`;
  }
}

export function loadLocalLeaderboard(): LocalLeaderboardState {
  const fallbackId = typeof window !== 'undefined' ? getOrCreatePlayerId() : 'p_local';
  const empty: LocalLeaderboardState = {
    playerId: fallbackId,
    games: {},
    totalPoints: 0,
    updatedAt: 0,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: LocalLeaderboardState = raw
      ? {
          playerId: typeof JSON.parse(raw)?.playerId === 'string' ? JSON.parse(raw).playerId : fallbackId,
          games: JSON.parse(raw)?.games && typeof JSON.parse(raw).games === 'object' ? JSON.parse(raw).games : {},
          totalPoints: Number(JSON.parse(raw)?.totalPoints) || 0,
          updatedAt: Number(JSON.parse(raw)?.updatedAt) || 0,
        }
      : empty;

    // Seed bests from legacy offline keys once if not recorded yet
    let hydrated = false;
    for (const meta of LEADERBOARD_GAMES) {
      if (!meta.bestKey || parsed.games[meta.id]) continue;
      const legacyBest = Number(localStorage.getItem(meta.bestKey) || 0) || 0;
      if (legacyBest > 0) {
        parsed.games[meta.id] = {
          best: legacyBest,
          points: calculateAwardPoints(meta.id, legacyBest, true),
          plays: 1,
          wins: 0,
          lastPlayedAt: Date.now(),
        };
        hydrated = true;
      }
    }
    parsed.totalPoints = sumTotalPoints(parsed.games);
    if (hydrated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return empty;
  }
}

export function saveLocalLeaderboard(state: LocalLeaderboardState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export interface ScoreAwardEventDetail {
  gameId: LeaderboardGameId;
  gameLabel: string;
  awarded: number;
  totalPoints: number;
  rawScore: number;
  isNewBest: boolean;
}

export function recordGameResult(
  gameId: LeaderboardGameId,
  rawScore: number,
  options: { won?: boolean; pointsOverride?: number } = {}
): { awarded: number; totalPoints: number; isNewBest: boolean } {
  const prev = loadLocalLeaderboard();
  const { next, awarded, isNewBest } = applyScoreToState(prev, gameId, rawScore, options);
  saveLocalLeaderboard(next);

  const meta = LEADERBOARD_GAMES.find((g) => g.id === gameId);
  if (typeof window !== 'undefined') {
    const detail: ScoreAwardEventDetail = {
      gameId,
      gameLabel: meta?.shortLabel || gameId,
      awarded,
      totalPoints: next.totalPoints,
      rawScore: Math.max(0, Math.floor(Number(rawScore) || 0)),
      isNewBest,
    };
    window.dispatchEvent(new CustomEvent<ScoreAwardEventDetail>('eitaaos:score-award', { detail }));
  }

  // Best-effort sync to server leaderboard API
  void syncScoreToServer(next, gameId);

  return { awarded, totalPoints: next.totalPoints, isNewBest };
}

async function syncScoreToServer(state: LocalLeaderboardState, lastGameId?: LeaderboardGameId): Promise<void> {
  if (typeof fetch === 'undefined') return;
  try {
    const profile = loadUserProfile();
    await fetch(apiUrl('/api/leaderboard/score'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: state.playerId,
        name: profile.displayName || 'کاربر',
        handle: profile.handle || '',
        platform: profile.primaryPlatform,
        avatarColor: profile.avatarColor,
        totalPoints: state.totalPoints,
        games: state.games,
        lastGameId,
      }),
    });
  } catch {
    // Offline or unreachable server — local leaderboard stays intact
  }
}

export async function fetchGlobalLeaderboard(
  gameFilter: 'all' | LeaderboardGameId = 'all'
): Promise<{ entries: LeaderboardEntry[]; source: 'server' | 'local' }> {
  const local = loadLocalLeaderboard();
  const profile = loadUserProfile();
  const currentEntry: LeaderboardEntry = {
    id: local.playerId,
    name: profile.displayName || 'شما',
    handle: profile.handle || '',
    platform: profile.primaryPlatform,
    avatarColor: profile.avatarColor || '#2563eb',
    totalPoints: local.totalPoints,
    games: local.games,
    updatedAt: local.updatedAt || Date.now(),
    isCurrentUser: true,
  };

  try {
    const q = gameFilter === 'all' ? '' : `?game=${encodeURIComponent(gameFilter)}`;
    const res = await fetch(apiUrl(`/api/leaderboard${q}`));
    if (!res.ok) throw new Error('bad-status');
    const data = (await res.json()) as { entries?: LeaderboardEntry[] };
    const serverEntries = Array.isArray(data.entries) ? data.entries : [];
    const merged = serverEntries.filter((e) => e.id !== local.playerId);
    merged.push(currentEntry);
    merged.sort((a, b) => getEntrySortScore(b, gameFilter) - getEntrySortScore(a, gameFilter));
    return { entries: merged, source: 'server' };
  } catch {
    return { entries: [currentEntry], source: 'local' };
  }
}

export function getEntrySortScore(
  entry: LeaderboardEntry,
  gameFilter: 'all' | LeaderboardGameId
): number {
  if (gameFilter === 'all') return entry.totalPoints || 0;
  return entry.games[gameFilter]?.points || 0;
}

export function rankEntries(
  entries: LeaderboardEntry[],
  gameFilter: 'all' | LeaderboardGameId = 'all'
): Array<LeaderboardEntry & { rank: number; displayPoints: number }> {
  const sorted = [...entries].sort(
    (a, b) => getEntrySortScore(b, gameFilter) - getEntrySortScore(a, gameFilter)
  );
  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    displayPoints: getEntrySortScore(entry, gameFilter),
  }));
}
