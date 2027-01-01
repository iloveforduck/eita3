import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Hls from 'hls.js';
import { apiUrl } from '../../utils/api';
import xAnimeLogo from '../../../x-anime-logo.webp';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Rewind,
  Scaling,
  Settings,
  Subtitles,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AnimeLibraryDetail, AnimeLibraryEpisode, AnimeLibrarySeason, AnimeLibraryKey } from '../../../server/animeLibraryService';

type QualityPreset = 'auto' | '720' | '320';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function isSafeHttps(url?: string): boolean {
  if (!url) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

function resolveMappedKeyUri(uri: string, keyMap?: Record<string, string>): string {
  const mapped = keyMap?.[uri];
  if (mapped && isSafeHttps(mapped)) return mapped;
  return uri;
}

function keyIndexFromUri(uri: string): number | null {
  try {
    const parsed = new URL(uri, window.location.href);
    for (const name of ['index', 'keyIndex', 'key', 'kid']) {
      const value = parsed.searchParams.get(name);
      if (value !== null && /^\d+$/.test(value)) return Number(value);
    }
    const match = parsed.pathname.match(/(?:^|\/)keys?[-_/](\d+)(?:\.key|\.bin)?$/i);
    return match ? Number(match[1]) : null;
  } catch {
    return null;
  }
}

function libraryKeyToBuffer(hex: string): ArrayBuffer | null {
  if (!/^[a-f0-9]{32}$/i.test(hex)) return null;
  const bytes = new Uint8Array(16);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes.buffer;
}

function formatEpisodeLabel(epNumber: number, rawTitle?: string): string {
  const title = (rawTitle || '').trim();
  if (!title) return `قسمت ${epNumber}`;
  const normalized = title.replace(/\s+/g, ' ');
  if (
    normalized === `قسمت ${epNumber}` ||
    normalized === `Episode ${epNumber}` ||
    normalized.startsWith(`قسمت ${epNumber} `) ||
    normalized.startsWith(`قسمت ${epNumber}:`) ||
    normalized.startsWith(`قسمت ${epNumber}-`)
  ) {
    return title;
  }
  return `قسمت ${epNumber}: ${title}`;
}

export function AnimeVideoPlayer({
  anime,
  season,
  episode,
  isWatched,
  onClose,
  onMarkWatched,
  onSelectEpisode,
}: {
  anime: AnimeLibraryDetail;
  season: AnimeLibrarySeason;
  episode: AnimeLibraryEpisode;
  isWatched: boolean;
  onClose: () => void;
  onMarkWatched: (seasonSlug: string, epNum: number) => void;
  onSelectEpisode: (ep: AnimeLibraryEpisode) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const subtitleTrackRef = useRef<HTMLTrackElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [quality, setQuality] = useState<QualityPreset>('720');
  const [levels, setLevels] = useState<Array<{ index: number; height: number }>>([]);
  const [activeResolution, setActiveResolution] = useState<string>('');
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSub, setShowSub] = useState(true);
  const [subtitleBottom, setSubtitleBottom] = useState(12);
  const [subtitleSize, setSubtitleSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [subtitleUrl, setSubtitleUrl] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [hoverTime, setHoverTime] = useState<{ pct: number; time: number } | null>(null);
  const [buffering, setBuffering] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamRetryKey, setStreamRetryKey] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [controlActivity, setControlActivity] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsLocked, setControlsLocked] = useState(false);
  const [aspectCover, setAspectCover] = useState(false);
  const [isPip, setIsPip] = useState(false);
  const [miniMode, setMiniMode] = useState(false);
  const [seekFeedback, setSeekFeedback] = useState<{ side: 'left' | 'right'; delta: number; key: number } | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [endedCountdown, setEndedCountdown] = useState<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onEnterPip = () => setIsPip(true);
    const onLeavePip = () => setIsPip(false);
    v.addEventListener('enterpictureinpicture', onEnterPip);
    v.addEventListener('leavepictureinpicture', onLeavePip);
    return () => {
      v.removeEventListener('enterpictureinpicture', onEnterPip);
      v.removeEventListener('leavepictureinpicture', onLeavePip);
    };
  }, []);

  // Expose Play/Pause/Seek/Prev/Next controls to OS/browser native PiP via MediaSession API
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      if (typeof MediaMetadata !== 'undefined') {
        ms.metadata = new MediaMetadata({
          title: formatEpisodeLabel(episode.number, episode.title),
          artist: `${anime.title} · فصل ${season.seasonNumber}`,
          artwork: episode.poster || anime.poster ? [{ src: episode.poster || anime.poster, sizes: '512x512' }] : [],
        });
      }
      ms.setActionHandler('play', () => videoRef.current?.play().catch(() => {}));
      ms.setActionHandler('pause', () => videoRef.current?.pause());
      ms.setActionHandler('seekbackward', (details) => {
        const v = videoRef.current;
        if (!v) return;
        v.currentTime = Math.max(0, v.currentTime - (details.seekOffset || 10));
      });
      ms.setActionHandler('seekforward', (details) => {
        const v = videoRef.current;
        if (!v) return;
        v.currentTime = Math.min(v.duration || Number.MAX_SAFE_INTEGER, v.currentTime + (details.seekOffset || 10));
      });
      ms.setActionHandler('previoustrack', () => {
        const idx = season.episodes.findIndex((e) => e.number === episode.number);
        if (idx > 0) onSelectEpisode(season.episodes[idx - 1]);
      });
      ms.setActionHandler('nexttrack', () => {
        const idx = season.episodes.findIndex((e) => e.number === episode.number);
        if (idx >= 0 && idx < season.episodes.length - 1) onSelectEpisode(season.episodes[idx + 1]);
      });
    } catch {
      // Ignore unsupported mediaSession action handlers
    }
    return () => {
      try {
        for (const action of ['play', 'pause', 'seekbackward', 'seekforward', 'previoustrack', 'nexttrack'] as const) {
          navigator.mediaSession.setActionHandler(action, null);
        }
      } catch {
        // ignore
      }
    };
  }, [anime.id, anime.title, anime.poster, season.seasonNumber, season.episodes, episode.number, episode.title, episode.poster, onSelectEpisode]);

  useEffect(() => {
    if (!controlsVisible || settingsOpen || streamError || !playing) return;
    const timer = window.setTimeout(() => setControlsVisible(false), controlsLocked ? 2200 : 3800);
    return () => window.clearTimeout(timer);
  }, [controlsVisible, controlActivity, settingsOpen, streamError, playing, controlsLocked]);

  useEffect(() => {
    if (endedCountdown === null) return;
    if (endedCountdown <= 0) {
      setEndedCountdown(null);
      const idx = season.episodes.findIndex((e) => e.number === episode.number);
      const nxt = idx >= 0 && idx < season.episodes.length - 1 ? season.episodes[idx + 1] : null;
      if (nxt) onSelectEpisode(nxt);
      return;
    }
    const t = window.setTimeout(() => setEndedCountdown((n) => (n === null ? null : n - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [endedCountdown, episode.number, season.episodes, onSelectEpisode]);

  useEffect(() => {
    setEndedCountdown(null);
  }, [anime.id, season.slug, episode.number]);

  const revealControls = () => {
    setControlsVisible(true);
    setControlActivity((n) => n + 1);
  };

  const progressKey = `eitaaos_anime_pos_${anime.id}_${season.slug}_${episode.number}`;
  const epIndex = season.episodes.findIndex((e) => e.number === episode.number);
  const prevEp = epIndex > 0 ? season.episodes[epIndex - 1] : null;
  const nextEp = epIndex >= 0 && epIndex < season.episodes.length - 1 ? season.episodes[epIndex + 1] : null;

  const hasExplicitQualityUrls = Boolean(isSafeHttps(episode.streamUrl320) || isSafeHttps(episode.streamUrl720));
  const resolvedStreamUrl = (() => {
    const s320 = isSafeHttps(episode.streamUrl320) ? episode.streamUrl320! : '';
    const s720 = isSafeHttps(episode.streamUrl720) ? episode.streamUrl720! : '';
    const auto = isSafeHttps(episode.streamUrl) ? episode.streamUrl : '';
    if (quality === '320' && s320) return s320;
    if (quality === '720' && s720) return s720;
    return auto || s720 || s320;
  })();

  const pendingSeekRef = useRef<number | null>(null);
  const lastEpisodeKeyRef = useRef<string>('');

  const applyQuality = (hls: Hls | null, avail: Array<{ index: number; height: number }>, preset: QualityPreset) => {
    if (!hls || avail.length === 0) return;
    if (preset === 'auto') {
      hls.currentLevel = -1;
      setActiveResolution('خودکار');
      return;
    }
    const sorted = [...avail].sort((a, b) => a.height - b.height);
    if (preset === '320') {
      const target = sorted.find((l) => l.height <= 400) || sorted[0];
      hls.currentLevel = target.index;
      setActiveResolution(`${target.height}p`);
    } else {
      const target = sorted.find((l) => l.height >= 600 && l.height <= 800) || sorted[sorted.length - 1];
      hls.currentLevel = target.index;
      setActiveResolution(`${target.height}p`);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const epIdentity = `${anime.id}:${season.slug}:${episode.number}`;
    if (lastEpisodeKeyRef.current === epIdentity && video.currentTime > 1) {
      pendingSeekRef.current = video.currentTime;
    } else {
      pendingSeekRef.current = null;
      lastEpisodeKeyRef.current = epIdentity;
    }

    setStreamError(null);
    setBuffering(true);
    setPlaying(false);
    if (pendingSeekRef.current === null) {
      setCurrentTime(0);
      setDuration(0);
    }
    setLevels([]);
    if (hasExplicitQualityUrls) {
      setActiveResolution(quality === '320' && episode.streamUrl320 ? '320p' : quality === '720' && episode.streamUrl720 ? '720p' : 'خودکار');
    } else {
      setActiveResolution('');
    }

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const url = resolvedStreamUrl;
    if (!isSafeHttps(url)) {
      setBuffering(false);
      setStreamError('لینک استریم مستقیم برای این قسمت ثبت نشده است. می‌توانید از پنل مدیریت → مدیریت SP لینک HTTPS (320p / 720p / HLS) خود را اضافه کنید.');
      return;
    }

    const restorePos = () => {
      try {
        const resumeAt = pendingSeekRef.current ?? Number(localStorage.getItem(progressKey) || 0);
        if (resumeAt > 2 && Number.isFinite(video.duration) && resumeAt < video.duration - 10) {
          video.currentTime = resumeAt;
        }
        pendingSeekRef.current = null;
      } catch {
        // ignore storage errors
      }
    };

    const isM3u8 = url.includes('.m3u8');
    if (isM3u8 && Hls.isSupported()) {
      let abortedForCustomKey = false;
      const failWithCustomKeyMessage = () => {
        if (abortedForCustomKey) return;
        abortedForCustomKey = true;
        setBuffering(false);
        setStreamError(
          'این قسمت روی سرور منبع با رمزنگاری اختصاصی منتشر شده و بدون کلید/پخش‌کننده اصلی مستقیماً در مرورگر قابل پخش نیست. می‌توانید زیرنویس فارسی را دریافت کنید یا از صفحه اصلی منبع مشاهده نمایید.'
        );
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
      };

      // Retry transient network/server overloads with bounded exponential backoff.
      // This avoids failing the player on a single slow response while keeping retries finite.
      const resilientLoadPolicy = {
        default: {
          maxTimeToFirstByteMs: 12000,
          maxLoadTimeMs: 30000,
          timeoutRetry: { maxNumRetry: 3, retryDelayMs: 1000, maxRetryDelayMs: 8000 },
          errorRetry: { maxNumRetry: 4, retryDelayMs: 1000, maxRetryDelayMs: 8000 },
        },
      };

      const libraryKeys = Array.isArray(episode.keys)
        ? [...episode.keys].filter((key): key is AnimeLibraryKey => Boolean(key && Number.isInteger(key.index) && /^[a-f0-9]{32}$/i.test(key.hex))).sort((a, b) => a.index - b.index)
        : [];
      const keyUriIndexes = new Map<string, number>();
      const usedKeyIndexes = new Set<number>();
      const LibraryKeyLoader = class extends Hls.DefaultConfig.loader {
        load(context: any, config: any, callbacks: any) {
          const decryptData = context.type === 'key' ? context.frag?.decryptdata : null;
          if (!decryptData || decryptData.method !== 'AES-128' || (decryptData.keyFormat && decryptData.keyFormat !== 'identity') || libraryKeys.length === 0) {
            super.load(context, config, callbacks);
            return;
          }

          const uri = String(context.url || '');
          let index = keyUriIndexes.get(uri) ?? keyIndexFromUri(uri);
          if (index === null || !libraryKeys.some((key) => key.index === index)) {
            const nextKey = libraryKeys.find((key) => !usedKeyIndexes.has(key.index)) || libraryKeys[0];
            index = nextKey.index;
          }
          keyUriIndexes.set(uri, index);
          usedKeyIndexes.add(index);
          const record = libraryKeys.find((key) => key.index === index);
          const data = record ? libraryKeyToBuffer(record.hex) : null;
          if (!data) {
            callbacks.onError({ code: 404, text: `Library AES-128 key ${index} is missing or invalid` }, context, null, this.stats);
            return;
          }

          const stats = this.stats;
          const now = performance.now();
          stats.aborted = false;
          stats.loaded = data.byteLength;
          stats.total = data.byteLength;
          stats.chunkCount = 1;
          stats.loading.start = now;
          stats.loading.first = now;
          stats.loading.end = now;
          stats.parsing.start = now;
          stats.parsing.end = now;
          stats.buffering.start = now;
          stats.buffering.first = now;
          stats.buffering.end = now;
          callbacks.onSuccess({ url: uri, data, code: 200, text: 'OK' }, stats, context, null);
        }
      };

      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 45,
        maxMaxBufferLength: 90,
        backBufferLength: 30,
        startFragPrefetch: true,
        ...(libraryKeys.length ? { loader: LibraryKeyLoader } : {}),
        keyLoadPolicy: resilientLoadPolicy,
        manifestLoadPolicy: resilientLoadPolicy,
        playlistLoadPolicy: resilientLoadPolicy,
        fragLoadPolicy: resilientLoadPolicy,
        xhrSetup: (xhr, reqUrl) => {
          if (!reqUrl) return;
          const mappedUrl = resolveMappedKeyUri(reqUrl, Array.isArray(episode.keys) ? undefined : episode.keys);
          if (mappedUrl !== reqUrl) {
            // hls.js has already opened the original URI; reopen it against the site's HTTPS key endpoint.
            xhr.open('GET', mappedUrl, true);
            return;
          }
          if (!mappedUrl.startsWith('https://') && !mappedUrl.startsWith('http://')) {
            failWithCustomKeyMessage();
            throw new Error('unsupported-key-uri');
          }
        },
      });
      hlsRef.current = hls;

      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (abortedForCustomKey) return;
        const avail = data.levels
          .map((lvl, index) => ({ index, height: lvl.height || 0 }))
          .filter((l) => l.height > 0);
        setLevels(avail);
        applyQuality(hls, avail, quality);
        setBuffering(false);
        restorePos();
        video.play().catch(() => {
          setPlaying(false);
        });
      });

      hls.on(Hls.Events.LEVEL_LOADED, (_event, data) => {
        if (abortedForCustomKey) return;
        const hasUnsupportedKey = data.details.fragments?.some((f) => {
          const keyUri = f.decryptdata?.uri;
          const isLibraryAesKey = Boolean(
            libraryKeys.length && f.decryptdata?.method === 'AES-128' &&
            (!f.decryptdata?.keyFormat || f.decryptdata.keyFormat === 'identity')
          );
          return Boolean(keyUri && !isSafeHttps(resolveMappedKeyUri(keyUri, Array.isArray(episode.keys) ? undefined : episode.keys)) && !isLibraryAesKey);
        });
        if (hasUnsupportedKey) {
          failWithCustomKeyMessage();
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        if (abortedForCustomKey) return;
        const lvl = hls.levels[data.level];
        if (lvl?.height) setActiveResolution(`${lvl.height}p`);
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (abortedForCustomKey || !data.fatal) return;
        setBuffering(false);
        if (data.details === Hls.ErrorDetails.KEY_LOAD_ERROR) {
          setStreamError('دریافت اطلاعات پخش از سرور ناموفق بود. ممکن است ترافیک سرور زیاد باشد؛ لطفاً کمی بعد دوباره تلاش کنید.');
          hls.destroy();
          hlsRef.current = null;
          return;
        }
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          setStreamError(
            'ترافیک سرور منبع زیاد است یا اتصال موقتاً در دسترس نیست. لطفاً چند لحظه صبر کنید و دوباره تلاش کنید.'
          );
        } else {
          setStreamError('پخش مستقیم این قسمت در مرورگر با خطا مواجه شد.');
        }
        hls.destroy();
        hlsRef.current = null;
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl') || !isM3u8) {
      video.src = url;
      video.addEventListener('loadedmetadata', () => {
        setBuffering(false);
        restorePos();
        video.play().catch(() => setPlaying(false));
      }, { once: true });
      video.addEventListener('error', () => {
        setBuffering(false);
        setStreamError('پخش مستقیم این قسمت در مرورگر امکان‌پذیر نشد.');
      }, { once: true });
    } else {
      setBuffering(false);
      setStreamError('مرورگر شما از پخش فرمت HLS پشتیبانی نمی‌کند.');
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeAttribute('src');
    };
  }, [resolvedStreamUrl, progressKey, anime.id, season.slug, episode.number, episode.keys, streamRetryKey]);

  useEffect(() => {
    if (!hasExplicitQualityUrls) {
      applyQuality(hlsRef.current, levels, quality);
    }
  }, [quality, levels, hasExplicitQualityUrls]);

  // Rewrite the visible source credit while preserving subtitle cue timing and format.
  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setSubtitleUrl(null);
    if (!isSafeHttps(episode.subtitleFa)) return;
    fetch(apiUrl(`/api/anime/subtitle?url=${encodeURIComponent(episode.subtitleFa)}`))
      .then((response) => {
        if (!response.ok) throw new Error('subtitle-fetch-failed');
        return response.text();
      })
      .then((body) => {
        if (cancelled) return;
        const progressiveCredits: Record<string, string> = {
          'ا': 'X', 'ان': 'X ', 'انی': 'X A', 'انیم': 'X An',
          'انیمه': 'X Ani', 'انیمه ': 'X Anim', 'انیمه ن': 'X Anime',
          'انیمه نی': 'X Anime', 'انیمه نین': 'X Anime',
          'انیمه نینج': 'X Anime', 'انیمه نینجا': 'X Anime',
        };
        const rewritten = body
          .replace(/<c\.anime-ninja-credit>([\s\S]*?)<\/c>/gi, (_match, raw: string) => {
            const key = raw.replace(/<[^>]*>/g, '');
            return `<c.anime-ninja-credit>${progressiveCredits[key] ?? (key ? 'X Anime' : '')}</c>`;
          })
          .replace(/anime[\s._-]*ninja/gi, 'X Anime');
        const blob = new Blob([rewritten], { type: 'text/vtt;charset=utf-8' });
        objectUrl = URL.createObjectURL(blob);
        setSubtitleUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setSubtitleUrl(episode.subtitleFa || null);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [episode.subtitleFa]);

  useEffect(() => {
    const trackElement = subtitleTrackRef.current;
    const track = trackElement?.track;
    if (!track || !trackElement) return;
    track.mode = showSub ? 'showing' : 'hidden';
    const applyPosition = () => {
      const cues = track.cues;
      if (!cues) return;
      for (let i = 0; i < cues.length; i += 1) {
        const cue = cues[i] as VTTCue;
        cue.snapToLines = false;
        cue.line = Math.max(55, Math.min(96, 100 - subtitleBottom));
        cue.position = 50;
        cue.align = 'center';
      }
    };
    applyPosition();
    track.addEventListener('cuechange', applyPosition);
    trackElement.addEventListener('load', applyPosition);
    return () => {
      track.removeEventListener('cuechange', applyPosition);
      trackElement.removeEventListener('load', applyPosition);
    };
  }, [showSub, subtitleBottom, subtitleUrl, episode.subtitleFa]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || streamError) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const flashSeekFeedback = (side: 'left' | 'right', delta: number) => {
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    setSeekFeedback({ side, delta, key: Date.now() });
    feedbackTimerRef.current = window.setTimeout(() => setSeekFeedback(null), 650);
  };

  const skipBy = (seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || Number.MAX_SAFE_INTEGER, v.currentTime + seconds));
    setCurrentTime(v.currentTime);
    flashSeekFeedback(seconds < 0 ? 'left' : 'right', seconds);
    revealControls();
  };

  const changePlaybackRate = (rate: number) => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
    setPlaybackRate(rate);
    setSettingsOpen(false);
    revealControls();
  };

  const changeVolume = (nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    const v = videoRef.current;
    if (v) { v.volume = clamped; v.muted = clamped === 0; }
    setVolume(clamped);
    setMuted(clamped === 0);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.volume === 0) { v.volume = 1; setVolume(1); }
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const togglePip = async () => {
    const v = videoRef.current as (HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> }) | null;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (v.requestPictureInPicture) {
        await v.requestPictureInPicture();
      }
    } catch {
      // ignore unsupported PiP
    }
  };

  const handleViewportTap = (e: React.MouseEvent<HTMLVideoElement>) => {
    if (controlsLocked) {
      revealControls();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const side: 'left' | 'right' = relX < 0.38 ? 'left' : relX > 0.62 ? 'right' : 'right';
    const isEdge = relX < 0.38 || relX > 0.62;
    const now = Date.now();

    if (isEdge && lastTapRef.current && lastTapRef.current.side === side && now - lastTapRef.current.time < 280) {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = null;
      skipBy(side === 'left' ? -10 : 10);
      return;
    }

    lastTapRef.current = isEdge ? { time: now, side } : null;
    if (singleTapTimerRef.current !== null) window.clearTimeout(singleTapTimerRef.current);
    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      revealControls();
      togglePlay();
    }, isEdge ? 190 : 0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        if (controlsLocked) {
          setControlsLocked(false);
          revealControls();
        } else {
          onClose();
        }
        return;
      }
      if (e.key.toLowerCase() === 'l') {
        setControlsLocked((v) => !v);
        revealControls();
        return;
      }
      if (controlsLocked) return;
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
        revealControls();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        skipBy(10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        skipBy(-10);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        changeVolume(volume + 0.1);
        revealControls();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        changeVolume(volume - 0.1);
        revealControls();
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
        revealControls();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
    if (v.buffered && v.buffered.length > 0) {
      setBufferedEnd(v.buffered.end(v.buffered.length - 1));
    }
    if (v.currentTime > 5 && Math.floor(v.currentTime) % 5 === 0) {
      try {
        localStorage.setItem(progressKey, String(Math.floor(v.currentTime)));
      } catch {
        // ignore
      }
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const subFontClass = subtitleSize === 'sm' ? 'text-[14px]' : subtitleSize === 'lg' ? 'text-[22px]' : 'text-[18px]';
  const showOverlay = controlsVisible || !playing || settingsOpen;

  return createPortal(
    <>
    <div
      className={
        miniMode
          ? 'fixed bottom-4 left-4 z-[140] w-[276px] sm:w-[340px] pointer-events-auto'
          : `fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex items-center justify-center ${isFullscreen ? 'p-0' : 'p-2 sm:p-5'}`
      }
      onClick={miniMode ? undefined : onClose}
    >
      <div
        ref={containerRef}
        onClick={(e) => e.stopPropagation()}
        className={
          miniMode
            ? 'w-full bg-[#070b14]/96 border border-white/25 rounded-2xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl flex flex-col'
            : `w-full bg-[#070b14] border border-white/15 overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.8)] animate-os-window flex flex-col ${isFullscreen ? 'h-full max-w-none max-h-none rounded-none' : 'max-w-4xl rounded-[28px] max-h-[94vh]'}`
        }
      >
        {/* Video Viewport */}
        <div
          className={`relative bg-black overflow-hidden shrink-0 select-none ${isFullscreen && !miniMode ? 'flex-1 min-h-0' : 'aspect-video'} ${subFontClass}`}
          onMouseMove={miniMode ? undefined : revealControls}
          onTouchStart={miniMode ? undefined : revealControls}
        >
          <video
            ref={videoRef}
            poster={episode.poster || anime.poster || undefined}
            playsInline
            crossOrigin="anonymous"
            onPlay={() => { setPlaying(true); setEndedCountdown(null); }}
            onPause={() => setPlaying(false)}
            onWaiting={() => setBuffering(true)}
            onCanPlay={() => setBuffering(false)}
            onEnded={() => {
              onMarkWatched(season.slug, episode.number);
              if (nextEp) setEndedCountdown(6);
            }}
            onTimeUpdate={handleTimeUpdate}
            onClick={miniMode ? togglePlay : handleViewportTap}
            className={`w-full h-full bg-black cursor-pointer transition-all ${aspectCover ? 'object-cover' : 'object-contain'}`}
          >
            {isSafeHttps(episode.subtitleFa) && (
              <track
                ref={subtitleTrackRef}
                kind="subtitles"
                src={subtitleUrl || episode.subtitleFa}
                srcLang="fa"
                label="فارسی"
                default={showSub}
              />
            )}
          </video>

          {/* X Anime supplied logo watermark — lower-right, slightly lower and larger */}
          <img
            src={xAnimeLogo}
            alt="X Anime"
            draggable={false}
            className={`absolute pointer-events-none select-none object-contain opacity-95 drop-shadow-[0_3px_12px_rgba(0,0,0,0.92)] z-15 ${
              miniMode
                ? 'bottom-1 right-1.5 w-[56px] sm:w-[68px] h-auto'
                : 'bottom-0.5 right-2 sm:bottom-1 sm:right-3 w-[118px] sm:w-[144px] md:w-[162px] h-auto'
            }`}
          />

          {/* Compact progress line visible along the bottom edge of Mini PiP viewport */}
          {miniMode && (
            <div
              dir="ltr"
              className="absolute inset-x-0 bottom-0 h-1 bg-white/20 z-20 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                const v = videoRef.current;
                if (!v || !duration) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                v.currentTime = pct * duration;
                setCurrentTime(v.currentTime);
              }}
            >
              <div className="h-full bg-amber-400" style={{ width: `${progressPct}%` }} />
            </div>
          )}

          {/* Always-visible quick top actions on Mini PiP */}
          {miniMode && (
            <div className="absolute top-1.5 inset-x-1.5 z-20 flex items-center justify-between gap-1 pointer-events-none">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setMiniMode(false); revealControls(); }}
                aria-label="بازگشت به نمای بزرگ"
                title="بزرگ‌نمایی"
                className="pointer-events-auto w-7 h-7 rounded-full bg-black/70 hover:bg-amber-400 hover:text-slate-950 text-white flex items-center justify-center backdrop-blur-md transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onClose(); }}
                aria-label="بستن مینی‌پلیر"
                title="بستن"
                className="pointer-events-auto w-7 h-7 rounded-full bg-black/70 hover:bg-rose-500 text-white flex items-center justify-center backdrop-blur-md transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Double-Tap Seek Feedback Badge */}
          {seekFeedback && (
            <div
              key={seekFeedback.key}
              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1 px-4 py-3 rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 text-white animate-calm-fade ${
                seekFeedback.side === 'left' ? 'left-6 sm:left-12' : 'right-6 sm:right-12'
              }`}
            >
              {seekFeedback.delta < 0 ? <Rewind className="w-6 h-6 text-amber-300" /> : <FastForward className="w-6 h-6 text-amber-300" />}
              <span className="text-xs font-black font-num">
                {seekFeedback.delta > 0 ? `+${seekFeedback.delta}` : seekFeedback.delta} ثانیه
              </span>
            </div>
          )}

          {/* Center Big Play Button when Paused */}
          {!playing && !buffering && !streamError && !controlsLocked && endedCountdown === null && (
            <button
              type="button"
              onClick={() => { revealControls(); togglePlay(); }}
              aria-label="پخش ویدیو"
              className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-full bg-amber-400/95 hover:bg-amber-300 text-slate-950 flex items-center justify-center shadow-[0_12px_40px_rgba(245,158,11,0.5)] transition-transform active:scale-95 ${
                miniMode ? 'w-11 h-11' : 'w-16 h-16 sm:w-20 sm:h-20'
              }`}
            >
              <Play className={`${miniMode ? 'w-5 h-5' : 'w-7 h-7 sm:w-8 sm:h-8'} fill-current ml-0.5`} />
            </button>
          )}

          {/* Lock Indicator Button (always accessible when locked) */}
          {!miniMode && controlsLocked && (
            <button
              type="button"
              onClick={() => { setControlsLocked(false); revealControls(); }}
              className={`absolute top-4 left-4 z-30 px-3.5 py-2 rounded-full bg-black/75 border border-amber-400/45 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 backdrop-blur-md transition-opacity ${
                controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>باز کردن قفل</span>
            </button>
          )}

          {/* Top Bar Overlay */}
          {!miniMode && !controlsLocked && (
            <div className={`absolute top-0 inset-x-0 z-20 p-3.5 sm:p-4 bg-gradient-to-b from-black/88 via-black/45 to-transparent flex items-start justify-between gap-3 transition-opacity duration-300 ${showOverlay ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
              <div className="min-w-0">
                <div className="text-[11px] text-amber-300 font-medium truncate">
                  {anime.title} · فصل {season.seasonNumber} ({season.title})
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
                  {formatEpisodeLabel(episode.number, episode.title)}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {activeResolution && !streamError && (
                  <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-mono-num text-white/90">
                    {activeResolution}
                  </span>
                )}
                {playbackRate !== 1 && (
                  <span className="px-2 py-1 rounded-full bg-amber-400/20 border border-amber-400/35 text-[10px] font-mono-num text-amber-200">
                    {playbackRate}x
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => { setControlsLocked(true); revealControls(); }}
                  aria-label="قفل کردن دکمه‌ها"
                  title="قفل کنترل‌ها (L)"
                  className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white/85 flex items-center justify-center transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="بستن پخش‌کننده"
                  className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Buffering Spinner */}
          {buffering && !streamError && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className="w-11 h-11 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
            </div>
          )}

          {/* Auto-Next Episode Countdown Overlay */}
          {endedCountdown !== null && nextEp && (
            <div className="absolute inset-0 z-30 bg-black/78 backdrop-blur-sm flex items-center justify-center p-5">
              <div className="max-w-sm w-full rounded-2xl bg-slate-900/95 border border-amber-400/30 p-5 text-center space-y-3 shadow-2xl">
                <div className="text-xs text-amber-300 font-bold">پخش خودکار قسمت بعدی</div>
                <div className="text-sm font-black text-white truncate">
                  {formatEpisodeLabel(nextEp.number, nextEp.title)}
                </div>
                <div className="text-2xl font-black font-num text-amber-300">{endedCountdown} ثانیه</div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEndedCountdown(null)}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
                  >
                    انصراف
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEndedCountdown(null); onSelectEpisode(nextEp); }}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-xs font-extrabold text-slate-950"
                  >
                    پخش فوری
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Friendly Fallback / Stream Error */}
          {streamError && (
            <div className="absolute inset-0 z-25 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">
              <div className="max-w-md text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">{streamError}</p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStreamError(null);
                      setBuffering(true);
                      setStreamRetryKey((key) => key + 1);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/25 text-sky-100 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>تلاش دوباره</span>
                  </button>
                  {isSafeHttps(episode.subtitleFa) && (
                    <a
                      href={episode.subtitleFa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Subtitles className="w-3.5 h-3.5 text-sky-300" />
                      <span>دانلود زیرنویس فارسی</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Bottom Controls */}
          {!miniMode && !controlsLocked && (
            <div className={`absolute bottom-0 inset-x-0 z-20 px-3.5 sm:px-4 pb-3 pt-8 bg-gradient-to-t from-black/92 via-black/58 to-transparent space-y-2 transition-opacity duration-300 ${showOverlay ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
              {/* Buffered Progress + Interactive Scrub Bar */}
              <div
                dir="ltr"
                className="relative h-5 flex items-center cursor-pointer group"
                onMouseMove={(e) => {
                  if (!duration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  setHoverTime({ pct: pct * 100, time: pct * duration });
                }}
                onMouseLeave={() => setHoverTime(null)}
                onClick={(e) => {
                  const v = videoRef.current;
                  if (!v || !duration) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  v.currentTime = pct * duration;
                  setCurrentTime(v.currentTime);
                  revealControls();
                }}
              >
                {hoverTime && (
                  <div
                    style={{ left: `${Math.max(5, Math.min(95, hoverTime.pct))}%` }}
                    className="pointer-events-none absolute -top-6 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-950/95 border border-white/15 text-[10px] font-mono-num text-amber-200 whitespace-nowrap"
                  >
                    {formatTime(hoverTime.time)}
                  </div>
                )}
                <div className="w-full h-1.5 group-hover:h-2 transition-all rounded-full bg-white/20 overflow-hidden relative">
                  <div
                    className="absolute inset-y-0 left-0 bg-white/35 rounded-full"
                    style={{ width: `${bufferedPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 to-amber-300 rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div
                  className="w-3.5 h-3.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)] absolute top-1/2 -translate-y-1/2 -translate-x-1/2 scale-90 group-hover:scale-110 transition-transform"
                  style={{ left: `${progressPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/90">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'توقف' : 'پخش'}
                    className="w-8 h-8 rounded-full bg-white text-slate-950 flex items-center justify-center shrink-0 hover:bg-amber-200 transition-colors"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => skipBy(-10)}
                    aria-label="۱۰ ثانیه عقب"
                    title="۱۰ ثانیه عقب"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  >
                    <Rewind className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => skipBy(10)}
                    aria-label="۱۰ ثانیه جلو"
                    title="۱۰ ثانیه جلو"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1.5 px-1">
                    <button type="button" onClick={toggleMute} aria-label={muted ? 'وصل صدا' : 'بی‌صدا'} className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center">
                      {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => changeVolume(Number(e.target.value))}
                      aria-label="میزان صدا"
                      className="hidden sm:block w-16 accent-amber-400"
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-white/80 tabular-nums">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {isSafeHttps(episode.subtitleFa) && (
                    <button
                      type="button"
                      onClick={() => setShowSub((s) => !s)}
                      title="روشن/خاموش کردن زیرنویس فارسی"
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1 ${
                        showSub ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40' : 'bg-white/10 text-white/65'
                      }`}
                    >
                      <Subtitles className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">زیرنویس</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onMarkWatched(season.slug, episode.number)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                      isWatched ? 'bg-emerald-500 text-white' : 'bg-white/10 hover:bg-emerald-500/30 text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{isWatched ? 'دیده‌شده' : 'ثبت'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectCover((v) => !v)}
                    aria-label="تغییر کادر تصویر"
                    title={aspectCover ? 'نمایش کامل (Fit)' : 'پر کردن صفحه (Fill)'}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${aspectCover ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                  >
                    <Scaling className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSettingsOpen(false); setMiniMode(true); }}
                    aria-label="حالت مینی‌پلیر (PiP)"
                    title="مینی‌پلیر شناور با دکمه‌های پخش"
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${miniMode || isPip ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                  >
                    <PictureInPicture2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen((v) => !v)}
                    aria-label="تنظیمات پخش"
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${settingsOpen ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dedicated Controls Bar on Floating Mini / PiP Mode */}
        {miniMode && (
          <div className="px-2.5 py-2 bg-[#0b1120] border-t border-white/10 flex items-center justify-between gap-2 text-white">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold truncate">{anime.title}</div>
              <div className="text-[10px] text-amber-300/90 font-num truncate">
                قسمت {episode.number} · {formatTime(currentTime)} / {formatTime(duration)}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => skipBy(-10)}
                aria-label="۱۰ ثانیه عقب"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <Rewind className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? 'توقف' : 'پخش'}
                className="w-8 h-8 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center shadow"
              >
                {playing ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => skipBy(10)}
                aria-label="۱۰ ثانیه جلو"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <FastForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'وصل صدا' : 'بی‌صدا'}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                {muted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        )}

        {/* Description + Prev/Next Episode Footer */}
        {!miniMode && (
          <div className={`p-4 space-y-3 border-t border-white/10 overflow-y-auto os-scroll ${isFullscreen ? 'hidden' : ''}`}>
            {episode.description && (
              <p className="text-xs text-white/70 leading-relaxed">{episode.description}</p>
            )}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!prevEp}
                onClick={() => prevEp && onSelectEpisode(prevEp)}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 disabled:opacity-35 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
                <span>قسمت قبلی</span>
              </button>
              <div className="text-[11px] text-white/45 font-num">
                {epIndex + 1} از {season.episodes.length} قسمت فصل {season.seasonNumber}
              </div>
              <button
                type="button"
                disabled={!nextEp}
                onClick={() => nextEp && onSelectEpisode(nextEp)}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>قسمت بعدی</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>

    {/* Responsive Settings Modal / Bottom Sheet (never clipped by video overflow) */}
    {settingsOpen && !miniMode && (
      <div
        className="fixed inset-0 z-[155] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-2.5 sm:p-4"
        onClick={() => setSettingsOpen(false)}
      >
        <div
          role="dialog"
          aria-label="تنظیمات پخش ویدیو"
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:w-80 max-w-[calc(100vw-1.25rem)] max-h-[82vh] overflow-y-auto os-scroll rounded-3xl sm:rounded-2xl border border-white/15 bg-slate-950/98 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.85)] space-y-4 text-white animate-os-sheet"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-amber-300" />
              <span className="text-sm font-black">تنظیمات پخش‌کننده</span>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              aria-label="بستن تنظیمات"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div>
            <div className="text-[11px] font-bold text-white/85 mb-2">کیفیت تصویر</div>
            <div className="grid grid-cols-3 gap-1.5">
              {([{ id: '320', label: '320p' }, { id: '720', label: '720p' }, { id: 'auto', label: 'خودکار' }] as const).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => { setQuality(q.id); setSettingsOpen(false); }}
                  className={`py-2 rounded-xl text-xs transition-colors ${quality === q.id ? 'bg-amber-400 text-slate-950 font-black' : 'bg-white/10 hover:bg-white/15 text-white/80'}`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold text-white/85 mb-2">سرعت پخش</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => changePlaybackRate(rate)}
                  className={`py-2 rounded-xl text-xs transition-colors ${playbackRate === rate ? 'bg-amber-400 text-slate-950 font-black' : 'bg-white/10 hover:bg-white/15 text-white/80'}`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => { setAspectCover((v) => !v); setSettingsOpen(false); }}
              className={`py-2 px-3 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 ${aspectCover ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white/85 hover:bg-white/15'}`}
            >
              <Scaling className="w-3.5 h-3.5" />
              <span>{aspectCover ? 'کادر کامل (Fill)' : 'کادر اصلی (Fit)'}</span>
            </button>
            <button
              type="button"
              onClick={() => { setSettingsOpen(false); void togglePip(); }}
              className={`py-2 px-3 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 ${isPip ? 'bg-sky-400 text-slate-950' : 'bg-white/10 text-white/85 hover:bg-white/15'}`}
            >
              <PictureInPicture2 className="w-3.5 h-3.5" />
              <span>PiP مرورگر</span>
            </button>
          </div>

          {isSafeHttps(episode.subtitleFa) && (
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-bold text-white/85">تنظیمات زیرنویس فارسی</div>
                <button
                  type="button"
                  onClick={() => setShowSub((s) => !s)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${showSub ? 'bg-sky-500/25 text-sky-200' : 'bg-white/10 text-white/60'}`}
                >
                  {showSub ? 'روشن' : 'خاموش'}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([{ id: 'sm', label: 'کوچک' }, { id: 'md', label: 'متوسط' }, { id: 'lg', label: 'بزرگ' }] as const).map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setSubtitleSize(sz.id)}
                    className={`py-1.5 rounded-xl text-xs ${subtitleSize === sz.id ? 'bg-sky-400 text-slate-950 font-black' : 'bg-white/10 text-white/80'}`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/65">فاصله از پایین</span>
                <span className="text-amber-300 font-num font-bold">{subtitleBottom}%</span>
              </div>
              <input
                type="range"
                min={4}
                max={40}
                step={1}
                value={subtitleBottom}
                onChange={(e) => setSubtitleBottom(Number(e.target.value))}
                aria-label="ارتفاع زیرنویس از پایین تصویر"
                className="w-full accent-amber-400"
              />
              <button type="button" onClick={() => setSubtitleBottom(12)} className="text-[11px] text-sky-300 hover:text-sky-200">
                بازنشانی جایگاه زیرنویس
              </button>
            </div>
          )}
        </div>
      </div>
    )}
    </>,
    document.body
  );
}
