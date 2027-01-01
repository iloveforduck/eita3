import { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { GENERATED_ASSETS } from '../data/assets';
import { apiUrl, webSocketUrl } from '../utils/api';
import type { SiteConfig } from '../types/os';
import { AdminPanelApp } from './apps/AdminPanelApp';

const INITIAL_CONFIG: SiteConfig = {
  version: 1,
  updatedAt: Date.now(),
  siteName: 'ایتا او‌اس',
  greetingSubtitle: 'نسخه ویژه با تم شیشه‌ای و بازی‌های منتخب',
  announcementEnabled: false,
  announcementText: '',
  maintenanceMode: false,
  maintenanceMessage: 'سایت در حال به‌روزرسانی است. لطفاً دقایقی دیگر سر بزنید.',
  defaultTheme: 'glass',
  defaultWallpaper: 'glass',
  disabledApps: [],
  appLabelOverrides: {},
  customCss: '',
  featuredSpyBadge: 'آنلاین چندنفره · ویس و چت زنده',
  customMusic: [],
  customAnime: [],
};

/**
 * Dedicated standalone Administration Studio served at `/admin`.
 * Completely separated from the user-facing Eitaa Mini App interface.
 */
export function StandaloneAdminPage() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(INITIAL_CONFIG);

  useEffect(() => {
    document.documentElement.classList.add('dark', 'theme-glass');
    document.title = 'پنل مدیریت | ایتا او‌اس';

    fetch(apiUrl('/api/site/config'))
      .then((r) => r.json())
      .then((json) => {
        if (json?.config) setSiteConfig(json.config);
      })
      .catch(() => {});

    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(webSocketUrl());
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'site:config' && msg.config) {
            setSiteConfig(msg.config);
          } else if (msg.type === 'welcome' && msg.siteConfig) {
            setSiteConfig(msg.siteConfig);
          }
        } catch {}
      };
    } catch {}
    return () => {
      try {
        ws?.close();
      } catch {}
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-slate-950 text-white select-none">
      {/* Subtle ambient Liquid Glass backdrop */}
      <div className="fixed inset-0 pointer-events-none">
        <img
          src={GENERATED_ASSETS.wallpaperGlass}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-35 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-950/85 to-indigo-950/90" />
      </div>

      {/* Standalone Console Header */}
      <header className="relative z-20 border-b border-white/10 bg-slate-950/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold truncate">استودیو مدیریت {siteConfig.siteName}</div>
              <div className="text-[11px] text-slate-400 truncate">مسیر اختصاصی خارج از مینی‌اپ</div>
            </div>
          </div>

          <a
            href="/"
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>بازگشت به مینی‌اپ</span>
          </a>
        </div>
      </header>

      {/* Main Standalone Admin Studio */}
      <main className="relative z-10 max-w-6xl mx-auto px-2 sm:px-6 py-4 sm:py-6">
        <AdminPanelApp
          siteConfig={siteConfig}
          onConfigUpdated={(next) => setSiteConfig(next)}
        />
      </main>
    </div>
  );
}
