import { useEffect, useState, useMemo } from 'react';
import {
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  Gauge,
  MapPin,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Wind,
  CloudFog,
  CloudLightning,
  Snowflake,
} from 'lucide-react';
import { triggerHaptic } from '../../utils/eitaa';
import { apiUrl } from '../../utils/api';

interface WeatherDataPayload {
  source: 'live' | 'cached';
  cityKey: string;
  cityName: string;
  updatedAt: number;
  data: {
    current: {
      temperature_2m: number;
      apparent_temperature: number;
      relative_humidity_2m: number;
      weather_code: number;
      wind_speed_10m: number;
      pressure_msl: number;
    };
    hourly: {
      time: string[];
      temperature_2m: number[];
      weather_code: number[];
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      uv_index_max: number[];
      sunrise: string[];
      sunset: string[];
    };
  };
}

const CITIES = [
  { key: 'tehran', name: 'تهران' },
  { key: 'mashhad', name: 'مشهد' },
  { key: 'isfahan', name: 'اصفهان' },
  { key: 'shiraz', name: 'شیراز' },
  { key: 'tabriz', name: 'تبریز' },
  { key: 'rasht', name: 'رشت' },
  { key: 'ahvaz', name: 'اهواز' },
  { key: 'bandar', name: 'بندرعباس' },
];

function describeCode(code: number): string {
  if (code === 0) return 'صاف و آفتابی';
  if (code === 1) return 'کمی ابری';
  if (code === 2) return 'نیمه‌ابری';
  if (code === 3) return 'تمام‌ابری';
  if (code === 45 || code === 48) return 'مه‌آلود';
  if (code >= 51 && code <= 57) return 'نم‌نم باران';
  if (code >= 61 && code <= 67) return 'بارانی';
  if (code >= 71 && code <= 77) return 'برفی';
  if (code >= 80 && code <= 82) return 'رگبار باران';
  if (code >= 95) return 'رعد و برق';
  return 'معتدل';
}

function WeatherGlyph({ code, className = 'w-6 h-6' }: { code: number; className?: string }) {
  if (code === 0) return <Sun className={`${className} text-amber-400`} />;
  if (code === 1 || code === 2) return <CloudSun className={`${className} text-amber-300`} />;
  if (code === 3) return <Cloud className={`${className} text-slate-300`} />;
  if (code === 45 || code === 48) return <CloudFog className={`${className} text-slate-300`} />;
  if (code >= 71 && code <= 77) return <Snowflake className={`${className} text-sky-200`} />;
  if (code >= 95) return <CloudLightning className={`${className} text-amber-300`} />;
  if (code >= 51) return <CloudRain className={`${className} text-sky-400`} />;
  return <CloudSun className={`${className} text-amber-300`} />;
}

function formatDayFa(iso: string, index: number): string {
  if (index === 0) return 'امروز';
  try {
    return new Intl.DateTimeFormat('fa-IR', { weekday: 'long' }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatHourFa(iso: string, index: number): string {
  if (index === 0) return 'اکنون';
  try {
    const h = new Date(iso).getHours();
    return `${String(h).padStart(2, '0')}:۰۰`;
  } catch {
    return '';
  }
}

export function WeatherApp() {
  const [cityKey, setCityKey] = useState('tehran');
  const [payload, setPayload] = useState<WeatherDataPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = async (targetCity: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(`/api/weather?city=${encodeURIComponent(targetCity)}`));
      if (!res.ok) throw new Error('fetch_failed');
      const json = (await res.json()) as WeatherDataPayload;
      setPayload(json);
    } catch {
      setError('دریافت اطلاعات آب‌وهوا ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeather(cityKey);
  }, [cityKey]);

  const hourlySlice = useMemo(() => {
    if (!payload) return [];
    const temps = payload.data.hourly.temperature_2m.slice(0, 12);
    const times = payload.data.hourly.time.slice(0, 12);
    const codes = payload.data.hourly.weather_code.slice(0, 12);
    return temps.map((t, i) => ({ temp: Math.round(t), time: times[i], code: codes[i] }));
  }, [payload]);

  const weekBounds = useMemo(() => {
    if (!payload) return { min: 0, max: 30 };
    const mins = payload.data.daily.temperature_2m_min;
    const maxs = payload.data.daily.temperature_2m_max;
    return { min: Math.min(...mins), max: Math.max(...maxs) };
  }, [payload]);

  const curvePath = useMemo(() => {
    if (hourlySlice.length < 2) return '';
    const temps = hourlySlice.map((h) => h.temp);
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const span = Math.max(1, max - min);
    const w = 520;
    const h = 64;
    const step = w / hourlySlice.length;
    return hourlySlice
      .map((item, i) => {
        // RTL grid: index 0 is on the RIGHT, last index is on the LEFT
        const x = w - (i + 0.5) * step;
        const y = h - 10 - ((item.temp - min) / span) * (h - 22);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [hourlySlice]);

  const skyTheme = (() => {
    const code = payload?.data.current.weather_code ?? 1;
    if (code >= 51) return 'from-slate-800 via-sky-950 to-slate-900';
    if (code === 0) return 'from-sky-700 via-blue-800 to-indigo-950';
    return 'from-slate-800 via-blue-950 to-slate-950';
  })();

  return (
    <div className={`min-h-full bg-gradient-to-b ${skyTheme} text-white p-4 sm:p-6`}>
      <div className="max-w-5xl mx-auto space-y-5">
        {/* City switcher row */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {CITIES.map((city) => {
              const active = city.key === cityKey;
              return (
                <button
                  key={city.key}
                  onClick={() => {
                    triggerHaptic('select');
                    setCityKey(city.key);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all min-h-[40px] ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'bg-white/10 text-white/85 hover:bg-white/20'
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => loadWeather(cityKey)}
            aria-label="بروزرسانی هواشناسی"
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-500/20 border border-rose-400/30 p-4 text-sm text-rose-100">
            {error}
          </div>
        )}

        {loading && !payload && (
          <div className="py-20 text-center text-white/70 text-sm">در حال دریافت اطلاعات هواشناسی...</div>
        )}

        {payload && (
          <>
            {/* Hero Temperature */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 py-4 px-2">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-sm text-white/80">
                  <MapPin className="w-4 h-4" />
                  <span>{payload.cityName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-white/65">
                    {payload.source === 'live' ? 'داده‌های لحظه‌ای' : 'گزارش مرجع آفلاین'}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-6xl sm:text-7xl font-bold font-num tracking-tight">
                    {Math.round(payload.data.current.temperature_2m)}°
                  </span>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-lg font-medium">
                      <WeatherGlyph code={payload.data.current.weather_code} className="w-7 h-7" />
                      <span>{describeCode(payload.data.current.weather_code)}</span>
                    </div>
                    <div className="text-xs sm:text-sm text-white/75 font-num">
                      بیشینه {Math.round(payload.data.daily.temperature_2m_max[0])}° · کمینه{' '}
                      {Math.round(payload.data.daily.temperature_2m_min[0])}° · احساس واقعی{' '}
                      {Math.round(payload.data.current.apparent_temperature)}°
                    </div>
                  </div>
                </div>
              </div>

              {/* Sunrise & Sunset */}
              <div className="flex items-center gap-6 text-xs text-white/80 font-num bg-white/10 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <Sunrise className="w-4 h-4 text-amber-300" />
                  <div>
                    <div className="text-white/55">طلوع</div>
                    <div className="font-semibold">
                      {(payload.data.daily.sunrise[0] || '').slice(11, 16) || '۰۶:۴۵'}
                    </div>
                  </div>
                </div>
                <div className="h-6 w-px bg-white/15" />
                <div className="flex items-center gap-2">
                  <Sunset className="w-4 h-4 text-orange-300" />
                  <div>
                    <div className="text-white/55">غروب</div>
                    <div className="font-semibold">
                      {(payload.data.daily.sunset[0] || '').slice(11, 16) || '۱۷:۱۵'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Hourly Strip + Mini SVG Curve */}
            <section className="rounded-3xl bg-white/10 backdrop-blur-md p-4 sm:p-5 space-y-4">
              <div className="text-xs text-white/70 font-medium">پیش‌بینی ساعتی امروز</div>
              <div className="overflow-x-auto no-scrollbar">
                <div className="min-w-[560px]">
                  <div className="grid grid-cols-12 gap-2 text-center">
                    {hourlySlice.map((item, idx) => (
                      <div key={item.time + idx} className="flex flex-col items-center gap-2 py-1">
                        <span className="text-[11px] text-white/70 font-num">
                          {formatHourFa(item.time, idx)}
                        </span>
                        <WeatherGlyph code={item.code} className="w-5 h-5" />
                        <span className="text-sm font-semibold font-num">{item.temp}°</span>
                      </div>
                    ))}
                  </div>
                  {curvePath && (
                    <svg
                      viewBox="0 0 520 64"
                      preserveAspectRatio="none"
                      className="w-full h-14 mt-1 overflow-visible"
                    >
                      <path
                        d={curvePath}
                        fill="none"
                        stroke="rgba(251, 191, 36, 0.9)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  )}
                </div>
              </div>
            </section>

            {/* Two-column Details + 7-Day Forecast */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <section className="lg:col-span-7 rounded-3xl bg-white/10 backdrop-blur-md p-4 sm:p-5 space-y-3">
                <div className="text-xs text-white/70 font-medium">پیش‌بینی ۷ روز آینده</div>
                <div className="divide-y divide-white/10">
                  {payload.data.daily.time.map((day, idx) => {
                    const minT = Math.round(payload.data.daily.temperature_2m_min[idx]);
                    const maxT = Math.round(payload.data.daily.temperature_2m_max[idx]);
                    const rangeSpan = Math.max(1, weekBounds.max - weekBounds.min);
                    const startPct = ((minT - weekBounds.min) / rangeSpan) * 100;
                    const widthPct = Math.max(10, ((maxT - minT) / rangeSpan) * 100);
                    return (
                      <div key={day} className="flex items-center justify-between gap-3 py-3">
                        <div className="w-24 text-sm font-medium">{formatDayFa(day, idx)}</div>
                        <div className="flex items-center gap-2 w-24 text-xs text-white/70">
                          <WeatherGlyph code={payload.data.daily.weather_code[idx]} className="w-5 h-5" />
                          <span className="truncate">{describeCode(payload.data.daily.weather_code[idx])}</span>
                        </div>
                        <div className="flex-1 flex items-center gap-2 font-num text-xs">
                          <span className="w-8 text-left text-white/65">{minT}°</span>
                          <div className="flex-1 h-1.5 rounded-full bg-white/15 relative overflow-hidden">
                            <div
                              className="absolute top-0 bottom-0 rounded-full bg-gradient-to-l from-amber-300 to-sky-400"
                              style={{ right: `${startPct}%`, width: `${widthPct}%` }}
                            />
                          </div>
                          <span className="w-8 font-semibold">{maxT}°</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-5 grid grid-cols-2 gap-3">
                <div className="rounded-3xl bg-white/10 backdrop-blur-md p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-xs text-white/70">
                    <Wind className="w-4 h-4 text-sky-300" />
                    <span>سرعت باد</span>
                  </div>
                  <div>
                    <div className="text-3xl font-bold font-num">
                      {Math.round(payload.data.current.wind_speed_10m)}
                    </div>
                    <div className="text-xs text-white/65">کیلومتر بر ساعت</div>
                  </div>
                </div>
                <div className="rounded-3xl bg-white/10 backdrop-blur-md p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-xs text-white/70">
                    <Droplets className="w-4 h-4 text-cyan-300" />
                    <span>رطوبت نسبی</span>
                  </div>
                  <div>
                    <div className="text-3xl font-bold font-num">
                      {Math.round(payload.data.current.relative_humidity_2m)}%
                    </div>
                    <div className="text-xs text-white/65">
                      {payload.data.current.relative_humidity_2m > 65 ? 'هوای مرطوب' : 'معتدل و خشک'}
                    </div>
                  </div>
                </div>
                <div className="rounded-3xl bg-white/10 backdrop-blur-md p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-xs text-white/70">
                    <Sun className="w-4 h-4 text-amber-300" />
                    <span>شاخص فرابنفش</span>
                  </div>
                  <div>
                    <div className="text-3xl font-bold font-num">
                      {Math.round(payload.data.daily.uv_index_max[0] ?? 4)}
                    </div>
                    <div className="text-xs text-white/65">
                      {(payload.data.daily.uv_index_max[0] ?? 4) >= 6 ? 'بالا' : 'متوسط'}
                    </div>
                  </div>
                </div>
                <div className="rounded-3xl bg-white/10 backdrop-blur-md p-4 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-xs text-white/70">
                    <Gauge className="w-4 h-4 text-emerald-300" />
                    <span>فشار هوا</span>
                  </div>
                  <div>
                    <div className="text-3xl font-bold font-num">
                      {Math.round(payload.data.current.pressure_msl)}
                    </div>
                    <div className="text-xs text-white/65">هکتوپاسکال</div>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
