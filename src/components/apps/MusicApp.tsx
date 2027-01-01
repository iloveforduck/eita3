import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  Download,
  ExternalLink,
  Flame,
  Heart,
  Mic2,
  Music,
  Pause,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
  AlertCircle,
} from 'lucide-react';
import { apiUrl } from '../../utils/api';
import { triggerHaptic } from '../../utils/eitaa';
import { MUSIC_TRACKS } from '../../data/content';
import type { MusicTrack } from '../../utils/musicEngine';

export interface LiveTrack {
  id: string;
  title: string;
  performer: string;
  album: string;
  cover: string | null;
  durationSec: number;
  sizeBytes: number;
  likeCount: number;
  listenCount: number;
  streamPath: string;
  downloadPath: string;
  isOfflineFallback?: boolean;
}

export interface LiveArtist {
  id: string;
  name: string;
  thumbnail: string | null;
  trackCount: number;
  listenCount: number;
  likeCount: number;
}

interface ConcertVideoItem {
  id: string;
  title: string;
  buttonTitle: string;
  buttonLink: string;
  videoUrl: string;
  poster: string;
}

// استخراج‌شده از video-ad-widget.js برای استفاده بومی در تب کنسرت‌ها
const CONCERT_VIDEOS: ConcertVideoItem[] = [
  {
    id: 'sohrab-pakzad',
    title: 'مال من باش — سهراب پاکزاد',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/MaleManBashSohrabPakzad.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/MaleManBashSohrabPakzad.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'naser-zeynali',
    title: 'با توام — ناصر زینلی',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/BaToamNaserZeynali.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/BaToamNaserZeynali.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'behnam-bani-1',
    title: 'خوشحالم — بهنام بانی',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/KhoshhalamBehnamBani.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/KhoshhalamBehnamBani.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'macan-band',
    title: 'ما ادامه داریم — ماکان بند',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/MaEdameDarimMacanBand.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/MaEdameDarimMacanBand.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'erfan-tahmasbi',
    title: 'کجایی — عرفان طهماسبی',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/KojaeiErfanTahmasbi.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/KojaeiErfanTahmasbi.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'meysam-ebrahimi',
    title: 'آهو — میثم ابراهیمی',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/AhooMeysamEbrahimi.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/AhooMeysamEbrahimi.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'behnam-bani-2',
    title: 'خواستم — بهنام بانی',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/KhastamBehnamBani.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/KhastamBehnamBani.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'xaniar',
    title: 'یکی بود یکی نبود — زانیار خسروی',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/YekiBoodYekiNaboodXaniarKhosravi.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/YekiBoodYekiNaboodXaniarKhosravi.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'mehdi-ahmadvand',
    title: 'آتیش‌پاره — مهدی احمدوند',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/AtishParehMehdiAhmadvand.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/AtishParehMehdiAhmadvand.jpg?host=cdn23.dooorbin.com',
  },
  {
    id: 'ehaam',
    title: 'سلطان قلب من — ایهام',
    buttonTitle: 'مشاهده منبع',
    buttonLink: 'https://musicradio.musiciom.ir/video-online-player',
    videoUrl:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/SoltaneGhalbeManEhaam.mp4?host=cdn23.dooorbin.com',
    poster:
      'https://vod.dooorbin.ir/uploaded/mp4/dl/musictv/ejrayezende/SoltaneGhalbeManEhaam.jpg?host=cdn23.dooorbin.com',
  },
]; //[cite: 1]

interface MusicAppProps {
  currentTrack: MusicTrack;
  isPlaying: boolean;
  progressSec: number;
  volume: number;
  shuffle: boolean;
  repeat: boolean;
  extraTracks?: MusicTrack[];
  activeLiveTrack?: LiveTrack | null;
  liveIsPlaying?: boolean;
  liveProgress?: number;
  liveDuration?: number;
  onPlayLiveTrack?: (track: LiveTrack, queue: LiveTrack[]) => void;
  onToggleLivePlay?: () => void;
  onSeekLive?: (sec: number) => void;
  onNextLive?: () => void;
  onPrevLive?: () => void;
  onSelectTrack: (track: MusicTrack, autoPlay?: boolean) => void;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
}

type MusicTab = 'new' | 'topweek' | 'topartist' | 'concerts' | 'search' | 'favorites' | 'ambient';

const FAVORITES_KEY = 'eitaa_music_favorites_v1';

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatSizeFa(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  const units = ['بایت', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(1)} ${units[idx]}`;
}

function formatCompact(n: number): string {
  if (!n || n <= 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function MusicApp({
  currentTrack,
  isPlaying,
  activeLiveTrack = null,
  liveIsPlaying = false,
  onPlayLiveTrack,
}: MusicAppProps) {
  const [tab, setTab] = useState<MusicTab>('new');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);

  const [newTracks, setNewTracks] = useState<LiveTrack[]>([]);
  const [topTracks, setTopTracks] = useState<LiveTrack[]>([]);
  const [topArtists, setTopArtists] = useState<LiveArtist[]>([]);
  const [selectedArtist, setSelectedArtist] = useState<LiveArtist | null>(null);
  const [artistTracks, setArtistTracks] = useState<LiveTrack[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LiveTrack[]>([]);
  const [searching, setSearching] = useState(false);

  const [activeConcert, setActiveConcert] = useState<ConcertVideoItem>(CONCERT_VIDEOS[0]);
  const [concertMuted, setConcertMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [favorites, setFavorites] = useState<LiveTrack[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {}
  }, [favorites]);

  const loadNewTracks = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl('/api/music/new'));
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      if (!res.ok) {
        setErrorMsg(data.error || 'ارتباط با سرویس آهنگیفای برقرار نشد.');
        setNewTracks([]);
        return;
      }
      setNewTracks(Array.isArray(data.tracks) ? data.tracks : []);
    } catch {
      setErrorMsg('خطا در دریافت لیست آهنگ‌های جدید.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTopTracks = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl('/api/music/top-tracks'));
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      if (!res.ok) {
        setErrorMsg(data.error || 'دریافت داغ‌ترین‌های هفته ناموفق بود.');
        return;
      }
      setTopTracks(Array.isArray(data.tracks) ? data.tracks : []);
    } catch {
      setErrorMsg('خطا در دریافت چارت هفتگی.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTopArtists = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl('/api/music/top-artists'));
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      if (!res.ok) {
        setErrorMsg(data.error || 'دریافت هنرمندان برتر ناموفق بود.');
        return;
      }
      setTopArtists(Array.isArray(data.artists) ? data.artists : []);
    } catch {
      setErrorMsg('خطا در دریافت لیست هنرمندان.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNewTracks();
  }, [loadNewTracks]);

  const handleTabChange = (next: MusicTab) => {
    triggerHaptic('select');
    setTab(next);
    setSelectedArtist(null);
    setErrorMsg(null);
    if (next === 'new' && newTracks.length === 0) void loadNewTracks();
    if (next === 'topweek' && topTracks.length === 0) void loadTopTracks();
    if (next === 'topartist' && topArtists.length === 0) void loadTopArtists();
    if (next === 'search') {
      window.setTimeout(() => searchInputRef.current?.focus(), 80);
    }
  };

  const handleOpenArtist = async (artist: LiveArtist) => {
    setSelectedArtist(artist);
    setArtistTracks([]);
    try {
      const res = await fetch(apiUrl(`/api/music/artist/${encodeURIComponent(artist.id)}`));
      const data = await res.json();
      setArtistTracks(Array.isArray(data.tracks) ? data.tracks : []);
    } catch {
      setErrorMsg('دریافت آثار این هنرمند ناموفق بود.');
    }
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl(`/api/music/search?q=${encodeURIComponent(q)}`));
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'خطا در جستجو');
        setSearchResults([]);
        return;
      }
      setSearchResults(Array.isArray(data.tracks) ? data.tracks : []);
    } catch {
      setErrorMsg('ارتباط برای جستجو برقرار نشد.');
    } finally {
      setSearching(false);
    }
  };

  const toggleFavorite = (track: LiveTrack) => {
    triggerHaptic('light');
    setFavorites((prev) =>
      prev.some((t) => t.id === track.id)
        ? prev.filter((t) => t.id !== track.id)
        : [track, ...prev]
    );
  };

  const handleDownload = async (track: LiveTrack) => {
    triggerHaptic('light');
    const url = apiUrl(track.downloadPath);
    try {
      const res = await fetch(url);
      if (!res.ok) {
        window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${track.title}.mp3`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const activeList = useMemo(() => {
    if (selectedArtist) return artistTracks;
    if (tab === 'new') return newTracks;
    if (tab === 'topweek') return topTracks;
    if (tab === 'search') return searchResults;
    if (tab === 'favorites') return favorites;
    return [];
  }, [artistTracks, favorites, newTracks, searchResults, selectedArtist, tab, topTracks]);

  const displayPlaying = Boolean(activeLiveTrack ? liveIsPlaying : isPlaying);

  const renderTrackCard = (track: LiveTrack, idx: number, list: LiveTrack[]) => {
    const active = activeLiveTrack?.id === track.id;
    const fav = favorites.some((t) => t.id === track.id);

    return (
      <div
        key={track.id}
        className={`flex items-center gap-3 p-2.5 rounded-2xl border transition-all ${
          active
            ? 'bg-rose-500/20 border-rose-400/40 shadow-[0_0_24px_rgba(244,63,94,0.16)]'
            : 'bg-white/[0.045] border-white/[0.07] active:scale-[0.99]'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onPlayLiveTrack?.(track, list);
          }}
          className="flex items-center gap-3 flex-1 min-w-0 text-right"
        >
          <div className="relative w-13 h-13 rounded-2xl overflow-hidden shrink-0 bg-gradient-to-br from-rose-600/80 to-indigo-950 flex items-center justify-center">
            {track.cover ? (
              <img
                src={track.cover}
                alt={track.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Music className="w-5 h-5 text-white/80" />
            )}
            <div
              className={`absolute inset-0 bg-black/45 flex items-center justify-center ${
                active ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {active && liveIsPlaying ? (
                <Pause className="w-4 h-4 text-white fill-current" />
              ) : (
                <Play className="w-4 h-4 text-white fill-current" />
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className={`text-[13px] font-bold truncate ${active ? 'text-rose-200' : 'text-white'}`}>
              {idx + 1}. {track.title}
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">{track.performer}</div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-1 font-num">
              <span>{formatSec(track.durationSec)}</span>
              <span>·</span>
              <span>{formatSizeFa(track.sizeBytes)}</span>
              {track.likeCount > 0 && (
                <>
                  <span>·</span>
                  <span>{formatCompact(track.likeCount)} ♥</span>
                </>
              )}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => toggleFavorite(track)}
            aria-label="علاقه‌مندی"
            className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center"
          >
            <Heart className={`w-4 h-4 ${fav ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`} />
          </button>
          <button
            type="button"
            onClick={() => void handleDownload(track)}
            aria-label={`دانلود ${track.title}`}
            className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/25 text-rose-200 flex items-center justify-center"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_rgba(244,63,94,0.18),_transparent_55%),linear-gradient(180deg,#140812_0%,#090a12_100%)] text-white pb-28">
      <div className="max-w-md mx-auto px-3.5 pt-4 space-y-4">
        {/* Mobile Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-600 to-fuchsia-700 flex items-center justify-center shadow-lg shadow-rose-950/60 shrink-0">
              <Disc3
                className={`w-5 h-5 text-white ${displayPlaying ? 'animate-spin' : ''}`}
                style={{ animationDuration: '5s' }}
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold truncate">ایتا موزیک</h2>
              <p className="text-[11px] text-rose-200/65 truncate">نسخه موبایل · آهنگیفای و کنسرت</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (tab === 'new') void loadNewTracks();
              else if (tab === 'topweek') void loadTopTracks();
              else if (tab === 'topartist') void loadTopArtists();
            }}
            aria-label="بروزرسانی"
            className="w-10 h-10 rounded-2xl bg-white/[0.08] border border-white/[0.08] flex items-center justify-center shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Mobile Scrollable Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              { id: 'new', label: 'جدید', icon: Music },
              { id: 'topweek', label: 'داغ', icon: Flame },
              { id: 'topartist', label: 'خوانندگان', icon: Mic2 },
              { id: 'concerts', label: 'کنسرت‌ها', icon: Tv },
              { id: 'search', label: 'جستجو', icon: Search },
              { id: 'favorites', label: `علاقه‌مندی (${favorites.length})`, icon: Heart },
              { id: 'ambient', label: 'آفلاین', icon: Sparkles },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`px-3 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-950/60'
                    : 'bg-white/[0.06] text-slate-300 border border-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Alert */}
        {(configured === false || errorMsg) && tab !== 'favorites' && tab !== 'ambient' && tab !== 'concerts' && (
          <div className="rounded-2xl bg-amber-500/12 border border-amber-400/25 p-3 flex items-start gap-2.5 text-xs text-amber-100">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>{errorMsg || 'تنظیمات آهنگیفای در سرور ناقص است.'}</div>
          </div>
        )}

        {/* Concerts Tab */}
        {tab === 'concerts' && (
          <div className="space-y-3">
            <div className="rounded-3xl overflow-hidden bg-black/70 border border-white/10 shadow-xl">
              <div className="relative aspect-video bg-black">
                <video
                  ref={videoRef}
                  key={activeConcert.videoUrl}
                  src={activeConcert.videoUrl}
                  poster={activeConcert.poster}
                  controls
                  playsInline
                  muted={concertMuted}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{activeConcert.title}</div>
                  <div className="text-[11px] text-slate-400">پخش آنلاین کنسرت</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConcertMuted((m) => !m)}
                    className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center"
                    aria-label="تغییر صدای ویدیو"
                  >
                    {concertMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <a
                    href={activeConcert.buttonLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 h-9 rounded-xl bg-rose-500/25 border border-rose-400/30 text-rose-200 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <span>منبع</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CONCERT_VIDEOS.map((item) => {
                const selected = item.id === activeConcert.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setActiveConcert(item);
                    }}
                    className={`rounded-2xl overflow-hidden text-right border transition-all ${
                      selected
                        ? 'border-rose-400 bg-rose-500/15'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <div className="relative aspect-video bg-slate-900">
                      <img
                        src={item.poster}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Play className="w-5 h-5 text-white fill-current" />
                      </div>
                    </div>
                    <div className="p-2 text-[11px] font-bold text-white truncate">{item.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Search Input */}
        {tab === 'search' && (
          <form onSubmit={(e) => void handleSearch(e)} className="flex gap-2">
            <input
              ref={searchInputRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="نام آهنگ یا خواننده..."
              className="flex-1 h-11 px-3.5 rounded-2xl bg-white/[0.07] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400/50"
            />
            <button
              type="submit"
              disabled={searching}
              className="px-4 h-11 rounded-2xl bg-rose-500 text-white text-xs font-bold"
            >
              {searching ? '...' : 'جستجو'}
            </button>
          </form>
        )}

        {/* Artists Tab */}
        {tab === 'topartist' && !selectedArtist && (
          <div className="space-y-2">
            {topArtists.map((artist, i) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => void handleOpenArtist(artist)}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.045] border border-white/[0.07] text-right"
              >
                <div className="w-12 h-12 rounded-2xl overflow-hidden bg-rose-950 shrink-0 flex items-center justify-center">
                  {artist.thumbnail ? (
                    <img
                      src={artist.thumbnail}
                      alt={artist.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Mic2 className="w-5 h-5 text-rose-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold truncate">
                    {i + 1}. {artist.name}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {artist.trackCount} آهنگ · {formatCompact(artist.listenCount)} شنیده
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Ambient Offline Tab */}
        {tab === 'ambient' && (
          <div className="space-y-2">
            {MUSIC_TRACKS.map((t, idx) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.045] border border-white/[0.07]"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {idx + 1}. {t.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{t.artist}</div>
                </div>
                <span className="text-[11px] text-rose-300 font-num">{formatSec(t.durationSec)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Track Lists */}
        {tab !== 'concerts' && tab !== 'ambient' && (tab !== 'topartist' || selectedArtist) && (
          <div className="space-y-2">
            {selectedArtist && (
              <button
                type="button"
                onClick={() => setSelectedArtist(null)}
                className="text-xs text-rose-300 font-bold py-1"
              >
                ← بازگشت به هنرمندان ({selectedArtist.name})
              </button>
            )}
            {activeList.map((track, idx) => renderTrackCard(track, idx, activeList))}
          </div>
        )}
      </div>
    </div>
  );
}