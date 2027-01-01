import type {
  LinkedSession,
  MessengerPlatform,
  PublicPlayerProfile,
  UserProfile,
} from '../types/profile';

const PROFILE_KEY = 'eitaaos_unified_profile_v1';

export const IRAN_CITIES = [
  'تهران',
  'مشهد',
  'اصفهان',
  'شیراز',
  'تبریز',
  'کرج',
  'اهواز',
  'قم',
  'رشت',
  'یزد',
  'کرمانشاه',
  'ارومیه',
  'زاهدان',
  'همدان',
  'ساری',
  'بندرعباس',
];

export const AVATAR_GRADIENTS = [
  '#2563eb',
  '#0d9488',
  '#d97706',
  '#e11d48',
  '#4f46e5',
  '#059669',
  '#0284c7',
  '#7c3aed',
];

export type DetectionSource = 'sdk' | 'query' | 'referrer' | 'userAgent' | 'default';

export interface DetectedMessengerContext {
  platform: MessengerPlatform;
  inMessenger: boolean;
  autoDetected: boolean;
  source: DetectionSource;
  sourceLabel: string;
  displayName?: string;
  handle?: string;
  avatarUrl?: string;
}

const PLATFORM_NAMES: Record<MessengerPlatform, string> = {
  bale: 'بله',
  telegram: 'تلگرام',
  eitaa: 'ایتا',
};

type MiniAppUser = {
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

type MiniAppSdk = {
  initData?: string;
  initDataUnsafe?: { user?: MiniAppUser };
  platform?: string;
  version?: string;
};

function extractUserFields(sdk?: MiniAppSdk) {
  const u = sdk?.initDataUnsafe?.user;
  if (!u) return { displayName: undefined, handle: undefined, avatarUrl: undefined };
  const displayName = `${u.first_name || ''} ${u.last_name || ''}`.trim() || undefined;
  const handle = u.username ? `@${u.username.replace(/^@+/, '')}` : undefined;
  const avatarUrl = u.photo_url || undefined;
  return { displayName, handle, avatarUrl };
}

export interface MessengerSignals {
  baleSdk?: MiniAppSdk;
  telegramSdk?: MiniAppSdk;
  eitaaSdk?: MiniAppSdk;
  hasTelegramProxy?: boolean;
  search?: string;
  hash?: string;
  referrer?: string;
  userAgent?: string;
}

function hasLiveSdkSignal(sdk?: MiniAppSdk): boolean {
  if (!sdk) return false;
  if (typeof sdk.initData === 'string' && sdk.initData.trim().length > 0) return true;
  if (sdk.initDataUnsafe?.user) return true;
  const ver = String(sdk.version || '').trim();
  const plat = String(sdk.platform || '').trim().toLowerCase();
  // Ignore desktop stub injected by eitaa-web-app.js (version "0.0", platform "unknown")
  const hasRealVersion = Boolean(ver && ver !== '0.0' && ver !== '0');
  const hasRealPlatform = Boolean(plat && plat !== 'unknown' && plat !== 'web');
  return hasRealVersion && hasRealPlatform;
}

export function detectMessengerFromSignals(signals: MessengerSignals): DetectedMessengerContext {
  // 1. Live SDK / WebView proxy detection (highest confidence)
  if (hasLiveSdkSignal(signals.baleSdk)) {
    return {
      platform: 'bale',
      inMessenger: Boolean(signals.baleSdk?.initData || signals.baleSdk?.initDataUnsafe?.user),
      autoDetected: true,
      source: 'sdk',
      sourceLabel: 'تشخیص خودکار از بله',
      ...extractUserFields(signals.baleSdk),
    };
  }
  if (hasLiveSdkSignal(signals.telegramSdk) || signals.hasTelegramProxy) {
    return {
      platform: 'telegram',
      inMessenger: Boolean(
        signals.telegramSdk?.initData ||
          signals.telegramSdk?.initDataUnsafe?.user ||
          signals.hasTelegramProxy
      ),
      autoDetected: true,
      source: 'sdk',
      sourceLabel: 'تشخیص خودکار از تلگرام',
      ...extractUserFields(signals.telegramSdk),
    };
  }
  if (hasLiveSdkSignal(signals.eitaaSdk)) {
    return {
      platform: 'eitaa',
      inMessenger: Boolean(signals.eitaaSdk?.initData || signals.eitaaSdk?.initDataUnsafe?.user),
      autoDetected: true,
      source: 'sdk',
      sourceLabel: 'تشخیص خودکار از ایتا',
      ...extractUserFields(signals.eitaaSdk),
    };
  }

  // 2. Query / Hash parameters injected by messenger webviews
  try {
    const search = new URLSearchParams(signals.search || '');
    const hashRaw = (signals.hash || '').replace(/^#/, '');
    const hashParams = new URLSearchParams(hashRaw);
    const rawPlatform = (
      search.get('platform') ||
      search.get('messenger') ||
      search.get('source') ||
      search.get('client') ||
      hashParams.get('platform') ||
      hashParams.get('messenger') ||
      hashParams.get('source') ||
      ''
    )
      .trim()
      .toLowerCase();

    if (rawPlatform === 'bale' || rawPlatform === 'telegram' || rawPlatform === 'eitaa') {
      const sdk =
        rawPlatform === 'bale'
          ? signals.baleSdk
          : rawPlatform === 'telegram'
            ? signals.telegramSdk
            : signals.eitaaSdk;
      return {
        platform: rawPlatform,
        inMessenger: true,
        autoDetected: true,
        source: 'query',
        sourceLabel: `تشخیص خودکار از ${PLATFORM_NAMES[rawPlatform]}`,
        ...extractUserFields(sdk),
      };
    }

    if (
      search.has('baleWebAppData') ||
      hashParams.has('baleWebAppData') ||
      search.has('baleWebAppPlatform') ||
      hashParams.has('baleWebAppPlatform')
    ) {
      return {
        platform: 'bale',
        inMessenger: true,
        autoDetected: true,
        source: 'query',
        sourceLabel: 'تشخیص خودکار از بله',
        ...extractUserFields(signals.baleSdk),
      };
    }

    if (
      search.has('tgWebAppStartParam') ||
      search.has('tgWebAppPlatform') ||
      search.has('tgWebAppData') ||
      hashParams.has('tgWebAppStartParam') ||
      hashParams.has('tgWebAppPlatform') ||
      hashParams.has('tgWebAppData')
    ) {
      return {
        platform: 'telegram',
        inMessenger: true,
        autoDetected: true,
        source: 'query',
        sourceLabel: 'تشخیص خودکار از تلگرام',
        ...extractUserFields(signals.telegramSdk),
      };
    }

    if (
      search.has('eitaaWebAppData') ||
      hashParams.has('eitaaWebAppData') ||
      search.has('eitaaWebAppPlatform') ||
      hashParams.has('eitaaWebAppPlatform')
    ) {
      return {
        platform: 'eitaa',
        inMessenger: true,
        autoDetected: true,
        source: 'query',
        sourceLabel: 'تشخیص خودکار از ایتا',
        ...extractUserFields(signals.eitaaSdk),
      };
    }
  } catch {}

  // 3. Referrer host check (when launched from web.eitaa.com, web.bale.ai, web.telegram.org)
  try {
    const ref = (signals.referrer || '').toLowerCase();
    if (ref.includes('bale.ai') || ref.includes('ble.ir')) {
      return {
        platform: 'bale',
        inMessenger: true,
        autoDetected: true,
        source: 'referrer',
        sourceLabel: 'تشخیص خودکار از بله',
        ...extractUserFields(signals.baleSdk),
      };
    }
    if (ref.includes('telegram.org') || ref.includes('t.me') || ref.includes('web.telegram')) {
      return {
        platform: 'telegram',
        inMessenger: true,
        autoDetected: true,
        source: 'referrer',
        sourceLabel: 'تشخیص خودکار از تلگرام',
        ...extractUserFields(signals.telegramSdk),
      };
    }
    if (ref.includes('eitaa.com') || ref.includes('eitaayar.ir')) {
      return {
        platform: 'eitaa',
        inMessenger: true,
        autoDetected: true,
        source: 'referrer',
        sourceLabel: 'تشخیص خودکار از ایتا',
        ...extractUserFields(signals.eitaaSdk),
      };
    }
  } catch {}

  // 4. User-Agent check (in-app WebView)
  try {
    const ua = (signals.userAgent || '').toLowerCase();
    if (ua.includes('bale')) {
      return {
        platform: 'bale',
        inMessenger: true,
        autoDetected: true,
        source: 'userAgent',
        sourceLabel: 'تشخیص خودکار از بله',
        ...extractUserFields(signals.baleSdk),
      };
    }
    if (ua.includes('telegram')) {
      return {
        platform: 'telegram',
        inMessenger: true,
        autoDetected: true,
        source: 'userAgent',
        sourceLabel: 'تشخیص خودکار از تلگرام',
        ...extractUserFields(signals.telegramSdk),
      };
    }
    if (ua.includes('eitaa')) {
      return {
        platform: 'eitaa',
        inMessenger: true,
        autoDetected: true,
        source: 'userAgent',
        sourceLabel: 'تشخیص خودکار از ایتا',
        ...extractUserFields(signals.eitaaSdk),
      };
    }
  } catch {}

  // 5. Standalone web browser fallback (clearly labeled)
  return {
    platform: 'eitaa',
    inMessenger: false,
    autoDetected: false,
    source: 'default',
    sourceLabel: 'مرورگر وب · پیش‌فرض ایتا',
  };
}

export function detectMessengerContext(): DetectedMessengerContext {
  if (typeof window === 'undefined') {
    return detectMessengerFromSignals({});
  }

  const win = window as unknown as {
    Eitaa?: { WebApp?: MiniAppSdk };
    Telegram?: { WebApp?: MiniAppSdk };
    Bale?: { WebApp?: MiniAppSdk };
    TelegramWebviewProxy?: unknown;
    TelegramWebview?: unknown;
  };

  return detectMessengerFromSignals({
    baleSdk: win.Bale?.WebApp,
    telegramSdk: win.Telegram?.WebApp,
    eitaaSdk: win.Eitaa?.WebApp,
    hasTelegramProxy: Boolean(win.TelegramWebviewProxy || win.TelegramWebview),
    search: window.location.search,
    hash: window.location.hash,
    referrer: typeof document !== 'undefined' ? document.referrer : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  });
}

export function normalizeHandle(raw: string): string {
  const cleaned = raw.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '').slice(0, 24);
  return cleaned ? `@${cleaned.toLowerCase()}` : '';
}

function buildDefaultSessions(
  platform: MessengerPlatform,
  displayName: string,
  handle: string,
  avatarUrl?: string
): LinkedSession[] {
  const now = Date.now();
  return (['eitaa', 'telegram', 'bale'] as MessengerPlatform[]).map((p) => ({
    platform: p,
    connected: p === platform,
    displayName: p === platform ? displayName : '',
    handle: p === platform ? handle : '',
    avatarUrl: p === platform ? avatarUrl : undefined,
    lastActiveAt: p === platform ? now : 0,
  }));
}

export function createInitialProfile(): UserProfile {
  const ctx = detectMessengerContext();
  const displayName = ctx.displayName || 'کاربر';
  const handle = ctx.handle || '';
  return {
    displayName,
    handle,
    age: null,
    city: 'تهران',
    bio: '',
    avatarUrl: ctx.avatarUrl,
    avatarColor: AVATAR_GRADIENTS[0],
    useMessengerAvatar: Boolean(ctx.avatarUrl),
    primaryPlatform: ctx.platform,
    sessions: buildDefaultSessions(ctx.platform, displayName, handle, ctx.avatarUrl),
    onboardingCompleted: false,
    updatedAt: Date.now(),
  };
}

export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      const detected = detectMessengerContext();
      // Always use live automatic detection so users never get stuck on a stale platform
      const primaryPlatform: MessengerPlatform = detected.autoDetected
        ? detected.platform
        : 'eitaa';

      const displayName = (parsed.displayName || detected.displayName || 'کاربر').slice(0, 32);
      const handle = normalizeHandle(parsed.handle || detected.handle || '');
      const now = Date.now();
      const sessions: LinkedSession[] =
        Array.isArray(parsed.sessions) && parsed.sessions.length > 0
          ? (['eitaa', 'telegram', 'bale'] as MessengerPlatform[]).map((p) => {
              const existing = parsed.sessions?.find((s) => s.platform === p);
              if (p === primaryPlatform && detected.autoDetected) {
                return {
                  platform: p,
                  connected: true,
                  displayName: existing?.displayName || detected.displayName || displayName,
                  handle: existing?.handle || detected.handle || handle,
                  avatarUrl: detected.avatarUrl || existing?.avatarUrl,
                  lastActiveAt: now,
                };
              }
              return (
                existing || {
                  platform: p,
                  connected: p === primaryPlatform,
                  displayName: p === primaryPlatform ? displayName : '',
                  handle: p === primaryPlatform ? handle : '',
                  lastActiveAt: p === primaryPlatform ? now : 0,
                }
              );
            })
          : buildDefaultSessions(primaryPlatform, displayName, handle, parsed.avatarUrl || detected.avatarUrl);

      return {
        displayName,
        handle,
        age:
          typeof parsed.age === 'number' && parsed.age >= 13 && parsed.age <= 99
            ? Math.round(parsed.age)
            : null,
        city: typeof parsed.city === 'string' && parsed.city.trim() ? parsed.city.trim().slice(0, 32) : 'تهران',
        bio: typeof parsed.bio === 'string' ? parsed.bio.slice(0, 140) : '',
        avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : detected.avatarUrl,
        avatarColor:
          typeof parsed.avatarColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.avatarColor)
            ? parsed.avatarColor
            : AVATAR_GRADIENTS[0],
        useMessengerAvatar: Boolean(parsed.useMessengerAvatar),
        primaryPlatform,
        sessions,
        onboardingCompleted: Boolean(parsed.onboardingCompleted),
        updatedAt: Number(parsed.updatedAt) || now,
      };
    }
  } catch {}
  return createInitialProfile();
}

export function saveUserProfile(profile: UserProfile): UserProfile {
  const next: UserProfile = {
    ...profile,
    displayName: (profile.displayName || 'کاربر').trim().slice(0, 32) || 'کاربر',
    handle: normalizeHandle(profile.handle || ''),
    city: (profile.city || 'تهران').trim().slice(0, 32),
    bio: (profile.bio || '').trim().slice(0, 140),
    updatedAt: Date.now(),
  };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    localStorage.setItem('eitaaos_player_name', next.displayName);
  } catch {}
  return next;
}

export function getEffectiveAvatarUrl(profile: UserProfile): string | undefined {
  if (profile.useMessengerAvatar) {
    const activeSession = profile.sessions.find(
      (s) => s.platform === profile.primaryPlatform && s.avatarUrl
    );
    if (activeSession?.avatarUrl) return activeSession.avatarUrl;
    const detected = detectMessengerContext();
    if (detected.avatarUrl) return detected.avatarUrl;
  }
  return profile.avatarUrl;
}

export function toPublicPlayerProfile(profile: UserProfile): PublicPlayerProfile {
  const avatarUrl = getEffectiveAvatarUrl(profile);
  // Skip sending oversized base64 images over WebSocket; only send short URLs or compact thumbs
  const safeAvatarUrl =
    avatarUrl && avatarUrl.length <= 16_000 ? avatarUrl : undefined;
  return {
    name: profile.displayName || 'کاربر',
    handle: profile.handle || '',
    platform: profile.primaryPlatform,
    avatarColor: profile.avatarColor || AVATAR_GRADIENTS[0],
    ...(safeAvatarUrl ? { avatarUrl: safeAvatarUrl } : {}),
  };
}

export async function compressAvatarFile(file: File, maxSize = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خواندن تصویر ناموفق بود.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('فرمت تصویر پشتیبانی نمی‌شود.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('خطا در پردازش تصویر.'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
