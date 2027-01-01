export interface EitaaUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

export interface EitaaWebApp {
  initData: string;
  initDataUnsafe?: {
    user?: EitaaUser;
    start_param?: string;
    auth_date?: number;
    hash?: string;
  };
  version?: string;
  platform?: string;
  colorScheme?: 'light' | 'dark';
  ready?: () => void;
  expand?: () => void;
  close?: () => void;
  enableClosingConfirmation?: () => void;
  disableClosingConfirmation?: () => void;
  BackButton?: {
    isVisible: boolean;
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick?: (cb: () => void) => void;
  };
  MainButton?: {
    text: string;
    isVisible: boolean;
    setText: (text: string) => void;
    show: () => void;
    hide: () => void;
    enable: () => void;
    disable: () => void;
    onClick: (cb: () => void) => void;
    offClick?: (cb: () => void) => void;
  };
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
}

declare global {
  interface Window {
    Eitaa?: {
      WebApp?: EitaaWebApp;
    };
  }
}

export interface ParsedStartParam {
  app?: 'spy' | 'weather' | 'markets' | 'games' | 'music' | 'anime' | 'xo';
  roomCode?: string;
}

/**
 * Parse Eitaa start_param / tgWebAppStartParam / room query parameter
 * Examples: "spy_AB42", "xo_1234", "weather", "music"
 */
export function parseStartParam(raw: string | null | undefined): ParsedStartParam {
  if (!raw) return {};
  const cleaned = raw.trim();
  if (!cleaned) return {};
  if (cleaned.startsWith('spy_')) {
    return { app: 'spy', roomCode: cleaned.slice(4).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) };
  }
  if (cleaned.startsWith('xo_')) {
    return { app: 'xo', roomCode: cleaned.slice(3).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) };
  }
  const known = ['spy', 'weather', 'markets', 'games', 'music', 'anime', 'xo'] as const;
  if (known.includes(cleaned as (typeof known)[number])) {
    return { app: cleaned as ParsedStartParam['app'] };
  }
  return {};
}

export function getEitaaWebApp(): EitaaWebApp | null {
  if (typeof window === 'undefined') return null;
  return window.Eitaa?.WebApp ?? null;
}

export function isRunningInEitaa(): boolean {
  const wa = getEitaaWebApp();
  if (!wa) return false;
  if (typeof wa.initData === 'string' && wa.initData.length > 0) return true;
  if (wa.initDataUnsafe?.user) return true;
  const ver = String(wa.version || '').trim();
  const plat = String(wa.platform || '').trim().toLowerCase();
  return Boolean(ver && ver !== '0.0' && ver !== '0' && plat && plat !== 'unknown' && plat !== 'web');
}

export function initEitaaSDK(): {
  inEitaa: boolean;
  user: EitaaUser | null;
  colorScheme: 'light' | 'dark' | null;
  platform: string;
  version: string;
  startParam: ParsedStartParam;
} {
  const wa = getEitaaWebApp();
  const inEitaa = isRunningInEitaa();
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const urlStart = params?.get('tgWebAppStartParam') || params?.get('startapp') || (params?.get('room') ? `spy_${params.get('room')}` : null);
  const startRaw = wa?.initDataUnsafe?.start_param || urlStart;

  if (wa && inEitaa) {
    try {
      wa.ready?.();
      wa.expand?.();
    } catch {
      // Safe fallback outside Eitaa client
    }
  }

  return {
    inEitaa,
    user: wa?.initDataUnsafe?.user ?? null,
    colorScheme: wa?.colorScheme ?? null,
    platform: wa?.platform && wa.platform !== 'unknown' ? wa.platform : 'web',
    version: wa?.version && wa.version !== '0.0' ? wa.version : '—',
    startParam: parseStartParam(startRaw),
  };
}

export function triggerHaptic(kind: 'light' | 'medium' | 'success' | 'warning' | 'select' = 'light'): void {
  const hf = getEitaaWebApp()?.HapticFeedback;
  if (!hf) return;
  try {
    if (kind === 'select') hf.selectionChanged();
    else if (kind === 'success' || kind === 'warning') hf.notificationOccurred(kind);
    else hf.impactOccurred(kind);
  } catch {
    // Ignore unsupported haptic calls
  }
}

export function syncEitaaBackButton(show: boolean, onBack?: () => void): () => void {
  const bb = getEitaaWebApp()?.BackButton;
  if (!bb) return () => {};
  try {
    if (show && onBack) {
      bb.show();
      bb.onClick(onBack);
    } else {
      bb.hide();
    }
  } catch {
    // Ignore
  }
  return () => {
    try {
      if (onBack && bb.offClick) bb.offClick(onBack);
    } catch {
      // Ignore
    }
  };
}
