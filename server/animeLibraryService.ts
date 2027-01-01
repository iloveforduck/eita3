import fs from 'node:fs';
import path from 'node:path';
import { loadLocalSp, type SpAnimeEntry, type SpEpisodeEntry } from './animeSpStore';

export interface AnimeLibraryKey {
  index: number;
  hex: string;
}

export interface AnimeLibraryEpisode {
  number: number;
  title: string;
  description: string;
  poster: string;
  streamUrl: string;
  streamUrl320?: string;
  streamUrl720?: string;
  subtitleFa: string;
  subtitleEn: string;
  watchUrl: string;
  seasonSlug: string;
  /** HLS key records carried by the Library, or explicit URI -> HTTPS endpoint mappings. */
  keys?: AnimeLibraryKey[] | Record<string, string>;
}

export interface AnimeLibrarySeason {
  slug: string;
  seasonNumber: number;
  title: string;
  year: number | null;
  episodeCount: number;
  episodes: AnimeLibraryEpisode[];
}

export interface AnimeLibrarySummary {
  id: string;
  title: string;
  poster: string;
  description: string;
  categories: string[];
  status: string;
  year: number | null;
  rating: number | null;
  seasonCount: number;
  episodeCount: number;
  hasSpMeta: boolean;
  spSource?: 'local' | 'remote' | 'merged' | 'none';
}

export interface AnimeLibraryDetail extends AnimeLibrarySummary {
  seasons: AnimeLibrarySeason[];
}

export interface AnimeLibraryStats {
  totalAnime: number;
  totalSeasons: number;
  totalEpisodes: number;
  spCount: number;
  localSpCount: number;
  categories: Array<{ name: string; count: number; samplePoster?: string; sampleTitle?: string }>;
  updatedAt: number;
  source: 'remote' | 'fallback';
}

interface SpEpisodeMeta {
  title?: string;
  spoiler?: string;
  description?: string;
  keys?: Record<string, string>;
}

interface SpAnimeMeta {
  title?: string;
  description?: string;
  synopsis?: string;
  categories?: unknown[];
  genres?: unknown[];
  status?: string;
  year?: number | string | null;
  rating?: number | string | null;
  poster?: string;
  episodes?: Record<string, SpEpisodeMeta>;
}

const DEFAULT_LIBRARY_URL = 'https://raw.githubusercontent.com/iloveforduck/ninja/HEAD/library.json';
const DEFAULT_SP_URL = 'https://raw.githubusercontent.com/iloveforduck/ninja/HEAD/SP.json';
const ALLOWED_DATA_HOSTS = new Set([
  'raw.githubusercontent.com',
  'gist.githubusercontent.com',
]);

const CACHE_TTL_MS = 15 * 60 * 1000;
const ERROR_CACHE_TTL_MS = 30 * 1000;
const REFRESH_COOLDOWN_MS = 20 * 1000;
const FETCH_TIMEOUT_MS = 20_000;
const LOCAL_LIBRARY_CANDIDATES = [
  path.resolve(process.cwd(), 'data/library.json'),
  path.resolve(process.cwd(), 'library.json'),
];
const LOCAL_SP_CANDIDATES = [
  path.resolve(process.cwd(), 'public/assets/aistudio/SP_e0d2017f.json'),
  path.resolve(process.cwd(), 'data/SP.json'),
  path.resolve(process.cwd(), 'SP.json'),
];

let cachedBundledSp: { loaded: boolean; data: { anime?: Record<string, SpAnimeMeta> } | null } = {
  loaded: false,
  data: null,
};

function loadBundledLibrary(): unknown | null {
  for (const file of LOCAL_LIBRARY_CANDIDATES) {
    try {
      if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
      console.error(`[anime-library] Failed to read ${file}:`, error);
    }
  }
  return null;
}

function loadBundledSp(): { anime?: Record<string, SpAnimeMeta> } | null {
  if (cachedBundledSp.loaded) return cachedBundledSp.data;
  for (const file of LOCAL_SP_CANDIDATES) {
    try {
      if (fs.existsSync(file)) {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { anime?: Record<string, SpAnimeMeta> };
        if (parsed && typeof parsed === 'object' && parsed.anime && Object.keys(parsed.anime).length > 0) {
          cachedBundledSp = { loaded: true, data: parsed };
          console.log(`[anime-library] Loaded bundled SP metadata from ${path.relative(process.cwd(), file)} (${Object.keys(parsed.anime).length} entries)`);
          return parsed;
        }
      }
    } catch (error) {
      console.error(`[anime-library] Failed to read bundled SP ${file}:`, error);
    }
  }
  cachedBundledSp = { loaded: true, data: null };
  return null;
}

function stripHtmlText(raw: string, titleHint?: string): string {
  if (!raw) return '';
  let text = raw
    .replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, (m) => {
      const inner = m.replace(/<[^>]+>/g, '').trim();
      if (titleHint && inner.replace(/\s+/g, '') === titleHint.trim().replace(/\s+/g, '')) return '';
      return '';
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (titleHint && text.startsWith(titleHint)) {
    const rest = text.slice(titleHint.length).trim();
    if (rest.length > 20) text = rest;
  }
  return text;
}

interface CachedLibrary {
  expiresAt: number;
  lastRefreshAt: number;
  stats: AnimeLibraryStats;
  summaries: AnimeLibrarySummary[];
  details: Map<string, AnimeLibraryDetail>;
}

let cache: CachedLibrary | null = null;
let inFlight: Promise<CachedLibrary> | null = null;

function isSafeHttpsUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function resolveSourceUrl(envValue: string | undefined, fallback: string): string {
  const candidate = envValue?.trim();
  if (!candidate) return fallback;
  const safe = isSafeHttpsUrl(candidate);
  if (!safe) return fallback;
  try {
    const host = new URL(safe).hostname.toLowerCase();
    if (!ALLOWED_DATA_HOSTS.has(host)) return fallback;
    return safe;
  } catch {
    return fallback;
  }
}

async function fetchJsonWithTimeout(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'EitaaOS-AnimeLibrary/1.0',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function normalizeCategories(spMeta?: SpAnimeMeta): string[] {
  const out: string[] = [];
  const raw = [...(Array.isArray(spMeta?.categories) ? spMeta.categories : []), ...(Array.isArray(spMeta?.genres) ? spMeta.genres : [])];
  for (const item of raw) {
    let name =
      typeof item === 'string'
        ? item.trim()
        : item && typeof item === 'object'
          ? String((item as { title?: unknown; name?: unknown }).title || (item as { name?: unknown }).name || '').trim()
          : '';
    if (name === 'تازه‌های انیمه نینجا') name = 'تازه‌های انیمه';
    if (name && !out.includes(name)) out.push(name);
  }
  return out.slice(0, 16);
}

function normalizeYear(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1950 || n > 2100) return null;
  return Math.round(n);
}

function normalizeRating(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || n > 10) return null;
  return Number(n.toFixed(1));
}

function mergeSpAnime(remote?: SpAnimeMeta, local?: SpAnimeEntry): { merged: SpAnimeEntry | undefined; source: 'local' | 'remote' | 'merged' | 'none' } {
  const hasRemote = Boolean(remote && Object.keys(remote).length > 0);
  const hasLocal = Boolean(local && Object.keys(local).length > 0);
  if (!hasRemote && !hasLocal) return { merged: undefined, source: 'none' };
  if (hasLocal && !hasRemote) return { merged: local, source: 'local' };
  if (hasRemote && !hasLocal) return { merged: remote as SpAnimeEntry, source: 'remote' };

  const episodes: Record<string, SpEpisodeEntry> = {
    ...((remote?.episodes as Record<string, SpEpisodeEntry>) || {}),
  };
  for (const [k, localEp] of Object.entries(local?.episodes || {})) {
    episodes[k] = { ...(episodes[k] || {}), ...localEp };
  }
  return {
    merged: {
      ...(remote as SpAnimeEntry),
      ...local,
      categories: local?.categories?.length ? local.categories : (remote?.categories as string[] | undefined),
      episodes,
    },
    source: 'merged',
  };
}

function parseLibraryAndSp(rawLib: unknown, rawSp: unknown, localAnimeMap: Record<string, SpAnimeEntry> = {}): CachedLibrary {
  const libObj = (rawLib && typeof rawLib === 'object' ? rawLib : {}) as {
    anime?: Record<string, Record<string, unknown>>;
  };
  const spObj = (rawSp && typeof rawSp === 'object' ? rawSp : {}) as {
    anime?: Record<string, SpAnimeMeta>;
  };

  const remoteSpMap = spObj.anime && typeof spObj.anime === 'object' ? spObj.anime : {};
  const libAnimeMap = libObj.anime && typeof libObj.anime === 'object' ? libObj.anime : {};
  const rawAnimeEntries = Object.entries(libAnimeMap);

  const details = new Map<string, AnimeLibraryDetail>();
  const summaries: AnimeLibrarySummary[] = [];
  const categoryCounter = new Map<string, { count: number; samplePoster?: string; sampleTitle?: string; fallbackPoster?: string; fallbackTitle?: string }>();
  const usedSamplePosters = new Set<string>();

  let totalSeasons = 0;
  let totalEpisodes = 0;
  let spCount = 0;
  let localSpCount = 0;

  for (const [id, rawAnime] of rawAnimeEntries) {
    if (!rawAnime || typeof rawAnime !== 'object') continue;
    const { merged: spMeta, source: spSource } = mergeSpAnime(remoteSpMap[id], localAnimeMap[id]);
    const hasSpMeta = Boolean(spMeta && (spMeta.description || spMeta.poster || (spMeta.categories && spMeta.categories.length) || (spMeta.episodes && Object.keys(spMeta.episodes).length)));
    if (hasSpMeta) spCount += 1;
    if (spSource === 'local' || spSource === 'merged') localSpCount += 1;

    const rawArcs = (rawAnime.arcs && typeof rawAnime.arcs === 'object'
      ? rawAnime.arcs
      : {}) as Record<string, Record<string, unknown>>;

    const seasons: AnimeLibrarySeason[] = [];
    let firstPoster = isSafeHttpsUrl(spMeta?.poster) || isSafeHttpsUrl(rawAnime.poster);

    for (const [slug, rawArc] of Object.entries(rawArcs)) {
      if (!rawArc || typeof rawArc !== 'object') continue;
      const rawEpisodes = (rawArc.episodes && typeof rawArc.episodes === 'object'
        ? rawArc.episodes
        : {}) as Record<string, Record<string, unknown>>;

      const episodes: AnimeLibraryEpisode[] = [];
      for (const [epKey, rawEp] of Object.entries(rawEpisodes)) {
        if (!rawEp || typeof rawEp !== 'object') continue;
        const epNum = Number(rawEp.number ?? epKey);
        const safeNum = Number.isFinite(epNum) && epNum >= 0 ? epNum : episodes.length + 1;
        const spEp = spMeta?.episodes?.[`${slug}:${safeNum}`] || spMeta?.episodes?.[`${slug}:${epKey}`];

        const epPoster = isSafeHttpsUrl(spEp?.poster) || isSafeHttpsUrl(rawEp.poster);
        if (!firstPoster && epPoster) firstPoster = epPoster;

        const streamUrl320 = isSafeHttpsUrl(spEp?.streamUrl320);
        const streamUrl720 = isSafeHttpsUrl(spEp?.streamUrl720);
        const primaryStream =
          isSafeHttpsUrl(spEp?.streamUrl) || streamUrl720 || streamUrl320 || isSafeHttpsUrl(rawEp.m3u8);

        episodes.push({
          number: safeNum,
          title: (spEp?.title || String(rawEp.title || `قسمت ${safeNum}`)).trim(),
          description: String(spEp?.spoiler || spEp?.description || '').trim(),
          poster: epPoster,
          streamUrl: primaryStream,
          ...(streamUrl320 ? { streamUrl320 } : {}),
          ...(streamUrl720 ? { streamUrl720 } : {}),
          subtitleFa: isSafeHttpsUrl(spEp?.subtitleFa) || isSafeHttpsUrl(rawEp.subtitleFa),
          subtitleEn: isSafeHttpsUrl(spEp?.subtitleEn) || isSafeHttpsUrl(rawEp.subtitleEn),
          watchUrl: isSafeHttpsUrl(spEp?.watchUrl) || isSafeHttpsUrl(rawEp.url),
          seasonSlug: slug,
          ...((Array.isArray(rawEp.keys) && rawEp.keys.length)
            ? { keys: rawEp.keys
                .filter((key): key is Record<string, unknown> => Boolean(key && typeof key === 'object'))
                .map((key) => ({
                  index: Number.isInteger(Number(key.index)) ? Number(key.index) : -1,
                  hex: typeof key.hex === 'string' ? key.hex.toLowerCase() : '',
                }))
                .filter((key) => key.index >= 0 && /^[a-f0-9]{32}$/i.test(key.hex)) }
            : (spEp?.keys && Object.keys(spEp.keys).length) ? { keys: spEp.keys } : {}),
        });
      }

      if (episodes.length === 0) continue;
      episodes.sort((a, b) => a.number - b.number);

      const seasonNumRaw = Number(rawArc.seasonNumber);
      const seasonNumber = Number.isFinite(seasonNumRaw) && seasonNumRaw > 0 ? Math.round(seasonNumRaw) : 1;

      seasons.push({
        slug,
        seasonNumber,
        title: String(rawArc.title || slug).trim(),
        year: normalizeYear(rawArc.year),
        episodeCount: episodes.length,
        episodes,
      });
    }

    if (seasons.length === 0) continue;

    // Proper season ordering: seasonNumber asc -> year asc -> title asc
    seasons.sort((a, b) => {
      if (a.seasonNumber !== b.seasonNumber) return a.seasonNumber - b.seasonNumber;
      const ya = a.year ?? 9999;
      const yb = b.year ?? 9999;
      if (ya !== yb) return ya - yb;
      return a.title.localeCompare(b.title, 'fa');
    });

    const episodeCount = seasons.reduce((acc, s) => acc + s.episodeCount, 0);
    totalSeasons += seasons.length;
    totalEpisodes += episodeCount;

    const title = String(spMeta?.title || rawAnime.title || id).trim();
    const categories = normalizeCategories(spMeta);
    for (const c of categories) {
      const prev = categoryCounter.get(c) || { count: 0 };
      prev.count += 1;
      if (firstPoster) {
        if (!prev.fallbackPoster) {
          prev.fallbackPoster = firstPoster;
          prev.fallbackTitle = title;
        }
        if (!prev.samplePoster && !usedSamplePosters.has(firstPoster)) {
          prev.samplePoster = firstPoster;
          prev.sampleTitle = title;
          usedSamplePosters.add(firstPoster);
        }
      }
      categoryCounter.set(c, prev);
    }

    const description = stripHtmlText(String(spMeta?.description || spMeta?.synopsis || ''), title);
    const year = normalizeYear(spMeta?.year) ?? seasons.find((s) => s.year)?.year ?? null;

    const summary: AnimeLibrarySummary = {
      id,
      title,
      poster: firstPoster,
      description,
      categories,
      status: String(spMeta?.status || '').trim(),
      year,
      rating: normalizeRating(spMeta?.rating),
      seasonCount: seasons.length,
      episodeCount,
      hasSpMeta,
      spSource,
    };

    summaries.push(summary);
    details.set(id, { ...summary, seasons });
  }

  // Include standalone anime created solely inside local SP store
  for (const [id, localMeta] of Object.entries(localAnimeMap)) {
    if (libAnimeMap[id]) continue;
    const seasonMap = new Map<string, AnimeLibraryEpisode[]>();
    for (const [key, ep] of Object.entries(localMeta.episodes || {})) {
      const splitIdx = key.lastIndexOf(':');
      const slug = splitIdx > 0 ? key.slice(0, splitIdx) : 'season-1';
      const numRaw = splitIdx > 0 ? Number(key.slice(splitIdx + 1)) : Number(key);
      const epNum = Number.isFinite(numRaw) && numRaw > 0 ? Math.round(numRaw) : (seasonMap.get(slug)?.length || 0) + 1;
      const streamUrl320 = isSafeHttpsUrl(ep.streamUrl320);
      const streamUrl720 = isSafeHttpsUrl(ep.streamUrl720);
      const primaryStream = isSafeHttpsUrl(ep.streamUrl) || streamUrl720 || streamUrl320;
      const list = seasonMap.get(slug) || [];
      list.push({
        number: epNum,
        title: (ep.title || `قسمت ${epNum}`).trim(),
        description: String(ep.spoiler || ep.description || '').trim(),
        poster: isSafeHttpsUrl(ep.poster) || isSafeHttpsUrl(localMeta.poster),
        streamUrl: primaryStream,
        ...(streamUrl320 ? { streamUrl320 } : {}),
        ...(streamUrl720 ? { streamUrl720 } : {}),
        subtitleFa: isSafeHttpsUrl(ep.subtitleFa),
        subtitleEn: isSafeHttpsUrl(ep.subtitleEn),
        watchUrl: isSafeHttpsUrl(ep.watchUrl),
        seasonSlug: slug,
        ...((ep.keys && Object.keys(ep.keys).length) ? { keys: ep.keys } : {}),
      });
      seasonMap.set(slug, list);
    }
    const seasons: AnimeLibrarySeason[] = Array.from(seasonMap.entries()).map(([slug, eps], idx) => {
      eps.sort((a, b) => a.number - b.number);
      const match = slug.match(/(\d+)/);
      const seasonNumber = match ? Math.max(1, Number(match[1])) : idx + 1;
      return {
        slug,
        seasonNumber,
        title: `فصل ${seasonNumber}`,
        year: normalizeYear(localMeta.year),
        episodeCount: eps.length,
        episodes: eps,
      };
    });
    seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
    const episodeCount = seasons.reduce((acc, s) => acc + s.episodeCount, 0);
    totalSeasons += seasons.length;
    totalEpisodes += episodeCount;
    spCount += 1;
    localSpCount += 1;

    const categories = normalizeCategories(localMeta);
    const localPoster = isSafeHttpsUrl(localMeta.poster);
    const localTitle = String(localMeta.title || id).trim();
    for (const c of categories) {
      const prev = categoryCounter.get(c) || { count: 0 };
      prev.count += 1;
      if (!prev.samplePoster && localPoster) {
        prev.samplePoster = localPoster;
        prev.sampleTitle = localTitle;
      }
      categoryCounter.set(c, prev);
    }

    const summary: AnimeLibrarySummary = {
      id,
      title: localTitle,
      poster: localPoster,
      description: stripHtmlText(String(localMeta.description || localMeta.synopsis || '')),
      categories,
      status: String(localMeta.status || '').trim(),
      year: normalizeYear(localMeta.year),
      rating: normalizeRating(localMeta.rating),
      seasonCount: seasons.length,
      episodeCount,
      hasSpMeta: true,
      spSource: 'local',
    };
    summaries.push(summary);
    details.set(id, { ...summary, seasons });
  }

  // Put richer multi-season & poster-ready titles higher, then Persian alpha
  summaries.sort((a, b) => {
    if (a.hasSpMeta !== b.hasSpMeta) return a.hasSpMeta ? -1 : 1;
    if (Boolean(a.poster) !== Boolean(b.poster)) return a.poster ? -1 : 1;
    return a.title.localeCompare(b.title, 'fa');
  });

  const categories = Array.from(categoryCounter.entries())
    .map(([name, info]) => {
      const poster = info.samplePoster || info.fallbackPoster;
      const sampleTitle = info.sampleTitle || info.fallbackTitle;
      return {
        name,
        count: info.count,
        ...(poster ? { samplePoster: poster } : {}),
        ...(sampleTitle ? { sampleTitle } : {}),
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'fa'));

  const now = Date.now();
  return {
    expiresAt: now + CACHE_TTL_MS,
    lastRefreshAt: now,
    stats: {
      totalAnime: summaries.length,
      totalSeasons,
      totalEpisodes,
      spCount,
      localSpCount,
      categories,
      updatedAt: now,
      source: 'remote',
    },
    summaries,
    details,
  };
}

let rawSnapshot: { rawLib: unknown; rawSp: unknown } | null = null;

export function invalidateAnimeLibraryCache(): void {
  if (rawSnapshot) {
    cache = parseLibraryAndSp(rawSnapshot.rawLib, rawSnapshot.rawSp, loadLocalSp().anime);
  } else {
    cache = null;
  }
}

export async function loadAnimeLibrary(forceRefresh = false): Promise<CachedLibrary> {
  const now = Date.now();
  if (cache && !forceRefresh && cache.expiresAt > now) {
    return cache;
  }
  if (cache && forceRefresh && now - cache.lastRefreshAt < REFRESH_COOLDOWN_MS) {
    return cache;
  }
  if (inFlight) return inFlight;

  inFlight = (async () => {
    const bundledLibrary = loadBundledLibrary();
    const bundledSp = loadBundledSp();
    const libUrl = resolveSourceUrl(process.env.ANIME_LIBRARY_URL, DEFAULT_LIBRARY_URL);
    const spUrl = resolveSourceUrl(process.env.ANIME_SP_URL, DEFAULT_SP_URL);
    try {
      const [rawLib, remoteSp] = await Promise.all([
        bundledLibrary ?? fetchJsonWithTimeout(libUrl),
        bundledLibrary || bundledSp ? Promise.resolve({ anime: {} }) : fetchJsonWithTimeout(spUrl).catch(() => ({ anime: {} })),
      ]);
      const mergedSp = {
        anime: {
          ...(bundledSp?.anime || {}),
          ...(((remoteSp as { anime?: Record<string, SpAnimeMeta> })?.anime) || {}),
        },
      };
      rawSnapshot = { rawLib, rawSp: mergedSp };
      const parsed = parseLibraryAndSp(rawLib, mergedSp, loadLocalSp().anime);
      if (bundledLibrary) parsed.stats.source = 'fallback';
      cache = parsed;
      return parsed;
    } catch {
      if (cache) {
        cache.expiresAt = Date.now() + ERROR_CACHE_TTL_MS;
        return cache;
      }
      const fallbackSp = bundledSp || { anime: {} };
      const localOnly = parseLibraryAndSp({ anime: {} }, fallbackSp, loadLocalSp().anime);
      return {
        ...localOnly,
        expiresAt: Date.now() + ERROR_CACHE_TTL_MS,
        stats: {
          ...localOnly.stats,
          source: 'fallback',
        },
      };
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

export async function queryAnimeLibrary(params: {
  q?: string;
  category?: string;
  multiSeasonOnly?: boolean;
  page?: number;
  limit?: number;
  forceRefresh?: boolean;
}) {
  const lib = await loadAnimeLibrary(params.forceRefresh);
  const q = (params.q || '').trim().toLowerCase();
  const category = (params.category || '').trim();
  const limit = Math.min(Math.max(Number(params.limit) || 24, 1), 60);
  const page = Math.max(Number(params.page) || 1, 1);

  let items = lib.summaries;
  if (category && category !== 'all') {
    items = items.filter((a) => a.categories.includes(category));
  }
  if (params.multiSeasonOnly) {
    items = items.filter((a) => a.seasonCount > 1);
  }
  if (q) {
    items = items.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.categories.some((c) => c.toLowerCase().includes(q)) ||
        a.description.toLowerCase().includes(q)
    );
  }

  const total = items.length;
  const start = (page - 1) * limit;
  const sliced = items.slice(start, start + limit);

  return {
    stats: lib.stats,
    total,
    page,
    limit,
    hasMore: start + sliced.length < total,
    items: sliced,
  };
}

export async function getAnimeLibraryDetail(id: string): Promise<AnimeLibraryDetail | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;
  const lib = await loadAnimeLibrary(false);
  return lib.details.get(cleanId) || null;
}
