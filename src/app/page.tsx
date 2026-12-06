'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { HUD } from '@/components/game/HUD';
import { strings } from '@/i18n/strings';
import { useGameStore } from '@/store/gameStore';
import { APP_VERSION } from '@/utils/version';

const GameCanvas = dynamic(
  () => import('@/components/game/GameCanvas').then((module) => module.GameCanvas),
  { ssr: false },
);

export default function Home() {
  const sceneReady = useGameStore((s) => s.sceneReady);
  const progress = useGameStore((s) => s.loadProgress);
  const language = useGameStore((s) => s.language);
  const [loaderGone, setLoaderGone] = useState(false);
  const t = strings[language];

  useEffect(() => {
    if (!sceneReady) return;
    const timer = window.setTimeout(() => setLoaderGone(true), 560);
    return () => window.clearTimeout(timer);
  }, [sceneReady]);

  useEffect(() => {
    const preventDefault = (event: Event) => event.preventDefault();
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('dragstart', preventDefault);
    const isNativeShell =
      typeof window !== 'undefined' &&
      ('__TAURI_INTERNALS__' in window ||
        '__TAURI__' in window ||
        'Capacitor' in window ||
        window.location.hostname === 'tauri.localhost' ||
        window.location.protocol === 'tauri:');
    if ('serviceWorker' in navigator) {
      if (isNativeShell) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
        if ('caches' in window) {
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .catch(() => {});
        }
      } else if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    }
    return () => {
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('dragstart', preventDefault);
    };
  }, []);

  const width = Math.max(6, Math.min(100, progress));

  return (
    <main className="fixed inset-0 h-full w-full overflow-hidden bg-[#06121f]">
      <GameCanvas />
      <HUD />

      {!loaderGone && (
        <div
          className={`pointer-events-none absolute inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-[#06121f] transition-opacity duration-500 ${
            sceneReady ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="relative flex flex-col items-center px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[#255c82] bg-[#0b2338] text-[#7dffc8]">
              <Snowflake size={28} />
            </div>
            <div className="font-display text-[11px] font-bold uppercase tracking-[0.45em] text-[#7dffc8]">
              {t.subtitle}
            </div>
            <h1 className="font-display mt-1 text-4xl font-black uppercase tracking-wide text-[#bfe9ff] sm:text-5xl">
              {t.loadingTitle}
            </h1>
            <p className="mt-2 text-xs font-semibold text-slate-300/75">{t.loadingSubtitle}</p>

            <div className="mt-7 w-56 sm:w-64">
              <div className="h-2 overflow-hidden rounded-sm border border-[#1d4a6b] bg-[#091c2e]">
                <div
                  className="h-full bg-[#7dffc8] transition-[width] duration-300"
                  style={{ width: `${width}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                <span>{t.loadingLabel}</span>
                <span className="font-mono-num text-[#bfe9ff]">{Math.round(width)}%</span>
              </div>
            </div>
          </div>

          <div className="font-mono-num absolute bottom-[max(1rem,env(safe-area-inset-bottom))] text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">
            v{APP_VERSION} · {t.credits}
          </div>
        </div>
      )}
    </main>
  );
}
