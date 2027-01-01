/**
 * Server-side Ahangify proxy with CSRF cookie-jar login.
 * Credentials are read strictly from environment variables:
 *   AHANGIFY_USERNAME, AHANGIFY_PASSWORD
 * Never hardcode credentials in source code.
 */

export interface AhangifyTrack {
  id: string;
  title: string;
  performer: string;
  album: string;
  cover: string | null;
  durationSec: number;
  sizeBytes: number;
  likeCount: number;
  listenCount: number;
  year?: number;
  streamPath: string;
  downloadPath: string;
}

export interface AhangifyArtist {
  id: string;
  name: string;
  thumbnail: string | null;
  trackCount: number;
  listenCount: number;
  likeCount: number;
}

const MAX_TRACK_SIZE = 20 * 1024 * 1024; // 20 MB (matches PHP bot guard)
const SESSION_TTL_MS = 1000 * 60 * 10; // Refresh cookie session every 10 min
const FETCH_TIMEOUT_MS = 12000;
const STREAM_HEADER_TIMEOUT_MS = 18000;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0';

let cookieJar = new Map<string, string>();
let lastLoginAt = 0;
let loginInFlight: Promise<boolean> | null = null;

function isConfigured(): boolean {
  return Boolean(process.env.AHANGIFY_USERNAME?.trim() && process.env.AHANGIFY_PASSWORD?.trim());
}

export function getAhangifyStatus() {
  return {
    configured: isConfigured(),
    hasSession: cookieJar.size > 0,
    lastLoginAt: lastLoginAt || null,
  };
}

function storeSetCookies(headers: Headers) {
  const getSetCookie = (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const rawList = typeof getSetCookie === 'function'
    ? getSetCookie.call(headers)
    : headers.get('set-cookie')
      ? [headers.get('set-cookie')!]
      : [];

  for (const raw of rawList) {
    const firstPart = raw.split(';')[0];
    const eqIdx = firstPart.indexOf('=');
    if (eqIdx > 0) {
      const name = firstPart.slice(0, eqIdx).trim();
      const val = firstPart.slice(eqIdx + 1).trim();
      if (name) cookieJar.set(name, val);
    }
  }
}

function cookieHeader(): string {
  return Array.from(cookieJar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function isAllowedAudioUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    // Block loopback, private, and link-local hosts
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return (
      host === 'ahangify.com' ||
      host.endsWith('.ahangify.com') ||
      host.endsWith('.ahangify.net') ||
      host.endsWith('.ahangifycdn.com')
    );
  } catch {
    return false;
  }
}

export function isSafeCoverUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function ensureAhangifySession(force = false): Promise<boolean> {
  if (!isConfigured()) return false;
  if (!force && cookieJar.size > 0 && Date.now() - lastLoginAt < SESSION_TTL_MS) {
    return true;
  }
  if (loginInFlight) return loginInFlight;

  loginInFlight = (async () => {
    try {
      const username = process.env.AHANGIFY_USERNAME!.trim();
      const password = process.env.AHANGIFY_PASSWORD!.trim();
      cookieJar = new Map();

      // Step 1: Fetch login page for CSRF _token & initial cookies
      const pageRes = await fetchWithTimeout('https://ahangify.com/login', {
        method: 'GET',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'fa,en-US;q=0.7,en;q=0.5',
          Referer: 'https://ahangify.com/login',
        },
      });
      storeSetCookies(pageRes.headers);
      const html = await pageRes.text();
      const match = html.match(/name="_token"\s+value="([^"]+)"/);
      if (!match) return false;

      // Step 2: Submit login form with _token
      const body = new URLSearchParams({
        _token: match[1],
        url: 'https://ahangify.com/login',
        username,
        password,
        remember: '1',
      });

      const loginRes = await fetchWithTimeout('https://ahangify.com/login', {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'fa,en-US;q=0.7,en;q=0.5',
          Referer: 'https://ahangify.com/login',
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: cookieHeader(),
        },
        body: body.toString(),
      });
      storeSetCookies(loginRes.headers);

      if (cookieJar.size > 0 && (loginRes.status === 200 || loginRes.status === 302)) {
        lastLoginAt = Date.now();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      loginInFlight = null;
    }
  })();

  return loginInFlight;
}

async function ahangifyApi(endpoint: string, params?: Record<string, string>): Promise<any> {
  await ensureAhangifySession(false);

  const url = new URL(`https://ahangify.com/app-api/${endpoint.replace(/^\/+/, '')}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') url.searchParams.set(k, v);
    }
  }

  const doFetch = async () =>
    fetchWithTimeout(url.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: 'https://ahangify.com/',
        ...(cookieJar.size > 0 ? { Cookie: cookieHeader() } : {}),
      },
    });

  let res = await doFetch();
  if ((res.status === 401 || res.status === 403) && isConfigured()) {
    const loggedIn = await ensureAhangifySession(true);
    if (loggedIn) {
      res = await doFetch();
    }
  }

  if (!res.ok) {
    throw new Error(`ahangify_http_${res.status}`);
  }
  return res.json();
}

function normalizeTrack(raw: any): AhangifyTrack | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!id) return null;
  const sizeBytes = Number(raw.size) || 0;
  if (sizeBytes > MAX_TRACK_SIZE) return null;

  return {
    id,
    title: String(raw.title || 'بدون عنوان').trim().slice(0, 120),
    performer: String(raw.performer || raw.artist_roles?.[0]?.artist?.name || 'هنرمند ناشناس')
      .trim()
      .slice(0, 100),
    album: String(raw.album?.name || raw.album_name || 'تک‌آهنگ').trim().slice(0, 100),
    cover: isSafeCoverUrl(raw.cover || raw.thumbnail),
    durationSec: Math.max(0, Math.round(Number(raw.duration) || 0)),
    sizeBytes,
    likeCount: Math.max(0, Math.round(Number(raw.like_count) || 0)),
    listenCount: Math.max(0, Math.round(Number(raw.listen_count || raw.play_count) || 0)),
    year: Number(raw.year) || undefined,
    streamPath: `/api/music/stream/${encodeURIComponent(id)}`,
    downloadPath: `/api/music/stream/${encodeURIComponent(id)}?download=1`,
  };
}

function normalizeArtist(raw: any): AhangifyArtist | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!id) return null;
  return {
    id,
    name: String(raw.name || 'هنرمند').trim().slice(0, 100),
    thumbnail: isSafeCoverUrl(raw.thumbnail || raw.cover),
    trackCount: Math.max(0, Math.round(Number(raw.track_count) || 0)),
    listenCount: Math.max(0, Math.round(Number(raw.track_listener_count) || 0)),
    likeCount: Math.max(0, Math.round(Number(raw.track_like_count) || 0)),
  };
}

export async function getNewTracks(): Promise<{ source: 'live'; tracks: AhangifyTrack[] }> {
  const data = await ahangifyApi('tracks');
  const list = Array.isArray(data) ? data : Array.isArray(data?.tracks) ? data.tracks : [];
  const tracks = list
    .slice(0, 50)
    .map(normalizeTrack)
    .filter((t: AhangifyTrack | null): t is AhangifyTrack => t !== null);
  return { source: 'live', tracks };
}

export async function getTopTracks(week = ''): Promise<{
  source: 'live';
  prevWeek: string | null;
  tracks: AhangifyTrack[];
}> {
  const data = await ahangifyApi('charts/tracks', week ? { week } : undefined);
  const chart = Array.isArray(data?.chart) ? data.chart : [];
  const tracks = chart
    .slice(0, 50)
    .map((entry: any) => normalizeTrack(entry?.art || entry))
    .filter((t: AhangifyTrack | null): t is AhangifyTrack => t !== null);
  return {
    source: 'live',
    prevWeek: data?.prev ? String(data.prev) : null,
    tracks,
  };
}

export async function getTopArtists(week = ''): Promise<{
  source: 'live';
  prevWeek: string | null;
  artists: AhangifyArtist[];
}> {
  const data = await ahangifyApi('charts/artists', week ? { week } : undefined);
  const chart = Array.isArray(data?.chart) ? data.chart : [];
  const artists = chart
    .slice(0, 50)
    .map((entry: any) => normalizeArtist(entry?.art || entry))
    .filter((a: AhangifyArtist | null): a is AhangifyArtist => a !== null);
  return {
    source: 'live',
    prevWeek: data?.prev ? String(data.prev) : null,
    artists,
  };
}

export async function searchAhangifyTracks(query: string): Promise<{
  source: 'live';
  tracks: AhangifyTrack[];
}> {
  const clean = query.trim().slice(0, 80);
  if (!clean) return { source: 'live', tracks: [] };
  const data = await ahangifyApi('search', { value: clean });
  const list = Array.isArray(data?.tracks) ? data.tracks : [];
  const tracks = list
    .slice(0, 50)
    .map(normalizeTrack)
    .filter((t: AhangifyTrack | null): t is AhangifyTrack => t !== null);
  return { source: 'live', tracks };
}

export async function getTrackDetail(trackId: string): Promise<{
  track: AhangifyTrack | null;
  audioUrl: string | null;
  albumName: string;
  albumLikes: number;
  artistName: string;
}> {
  const cleanId = trackId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) throw new Error('invalid_track_id');
  const data = await ahangifyApi(`tracks/${encodeURIComponent(cleanId)}`);
  const rawTrack = data?.track || data;
  const candidateUrl =
    rawTrack?.audio_url ||
    rawTrack?.stream_url ||
    rawTrack?.file_url ||
    rawTrack?.download_url ||
    rawTrack?.mp3 ||
    rawTrack?.file ||
    rawTrack?.audio ||
    rawTrack?.link ||
    rawTrack?.src ||
    data?.audio_url ||
    data?.stream_url ||
    data?.url ||
    null;

  return {
    track: normalizeTrack(rawTrack),
    audioUrl: typeof candidateUrl === 'string' && isAllowedAudioUrl(candidateUrl) ? candidateUrl : null,
    albumName: String(data?.album?.name || rawTrack?.album_name || 'تک‌آهنگ'),
    albumLikes: Math.max(0, Math.round(Number(data?.album?.track_like_count) || 0)),
    artistName: String(rawTrack?.artist_roles?.[0]?.artist?.name || rawTrack?.performer || 'هنرمند'),
  };
}

export async function getArtistTracks(artistId: string): Promise<{
  artist: AhangifyArtist | null;
  tracks: AhangifyTrack[];
}> {
  const cleanId = artistId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) throw new Error('invalid_artist_id');
  const data = await ahangifyApi(`artists/${encodeURIComponent(cleanId)}`);
  const rawArtist = data?.artist || data;
  const rawTracks = Array.isArray(data?.tracks)
    ? data.tracks
    : Array.isArray(rawArtist?.tracks)
      ? rawArtist.tracks
      : [];
  return {
    artist: normalizeArtist(rawArtist),
    tracks: rawTracks
      .slice(0, 40)
      .map(normalizeTrack)
      .filter((t: AhangifyTrack | null): t is AhangifyTrack => t !== null),
  };
}

export async function fetchTrackStream(
  trackId: string,
  rangeHeader?: string
): Promise<{ response: Response; filename: string } | null> {
  const cleanId = trackId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;
  const detail = await getTrackDetail(cleanId);
  const directCandidates = [
    detail.audioUrl,
    `https://ahangify.com/app-api/tracks/${encodeURIComponent(cleanId)}/stream`,
    `https://ahangify.com/app-api/tracks/${encodeURIComponent(cleanId)}/download`,
  ].filter((u): u is string => typeof u === 'string' && isAllowedAudioUrl(u));

  const safeTitle = (detail.track?.title || cleanId).replace(/[^\p{L}\p{N}\-_ ]/gu, '').trim() || cleanId;
  const filename = `${safeTitle}.mp3`;

  for (const url of directCandidates) {
    try {
      const headers: Record<string, string> = {
        'User-Agent': USER_AGENT,
        Referer: 'https://ahangify.com/',
      };
      if (cookieJar.size > 0) headers.Cookie = cookieHeader();
      if (rangeHeader) headers.Range = rangeHeader;

      const res = await fetchWithTimeout(
        url,
        { method: 'GET', headers, redirect: 'follow' },
        STREAM_HEADER_TIMEOUT_MS
      );
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (
        res.ok &&
        res.body &&
        (contentType.includes('audio') ||
          contentType.includes('octet-stream') ||
          contentType.includes('mpeg') ||
          res.status === 206)
      ) {
        return { response: res, filename };
      }
      // Release unused response body so sockets do not leak
      await res.body?.cancel().catch(() => {});
    } catch {
      // try next candidate
    }
  }
  return null;
}

// Background cookie refresh every 10 minutes only when credentials are configured
let refreshTimer: NodeJS.Timeout | null = null;
export function startAhangifySessionKeeper() {
  if (!isConfigured() || refreshTimer) return;
  void ensureAhangifySession(true);
  refreshTimer = setInterval(() => {
    void ensureAhangifySession(true);
  }, SESSION_TTL_MS);
  refreshTimer.unref?.();
}
