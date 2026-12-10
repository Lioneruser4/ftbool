export interface TelegramWebApp {
  initData?: string;
  platform?: string;
  version?: string;
  isExpanded?: boolean;
  isFullscreen?: boolean;
  ready: () => void;
  expand: () => void;
  close?: () => void;
  requestFullscreen?: () => void;
  exitFullscreen?: () => void;
  disableVerticalSwipes?: () => void;
  enableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  onEvent?: (eventType: string, cb: () => void) => void;
  offEvent?: (eventType: string, cb: () => void) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  const tg = window.Telegram?.WebApp;
  if (!tg) return null;
  // Detect genuine Telegram WebView context (initData present or platform != 'unknown')
  const inTelegram =
    Boolean(tg.initData && tg.initData.length > 0) ||
    (Boolean(tg.platform) && tg.platform !== 'unknown');
  return inTelegram ? tg : null;
}

export function initTelegramFullscreen(
  onFullscreenChange?: (isFs: boolean) => void,
): () => void {
  let activeTg: TelegramWebApp | null = null;
  let boundHandler: (() => void) | null = null;
  let firstTouchRetryBound = false;

  const applyFullscreen = () => {
    const tg = getTelegramWebApp();
    if (!tg) return;
    activeTg = tg;

    try {
      tg.ready();
      tg.expand();
      tg.disableVerticalSwipes?.();
      tg.setHeaderColor?.('#090d12');
      tg.setBackgroundColor?.('#090d12');
      if (!tg.isFullscreen) {
        tg.requestFullscreen?.();
      }
      onFullscreenChange?.(Boolean(tg.isFullscreen || tg.isExpanded));
    } catch {
      // Ignore on older Telegram WebView versions where optional APIs are unsupported
    }

    if (!boundHandler && tg.onEvent) {
      boundHandler = () => {
        window.scrollTo(0, 0);
        window.dispatchEvent(new Event('resize'));
        onFullscreenChange?.(Boolean(tg.isFullscreen || tg.isExpanded));
      };
      tg.onEvent('fullscreenChanged', boundHandler);
      tg.onEvent('viewportChanged', boundHandler);
    }

    if (!firstTouchRetryBound) {
      firstTouchRetryBound = true;
      const onFirstGesture = () => {
        try {
          if (activeTg && !activeTg.isFullscreen) {
            activeTg.expand();
            activeTg.requestFullscreen?.();
          }
        } catch {
          // ignore
        }
        window.removeEventListener('pointerdown', onFirstGesture);
      };
      window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    }
  };

  applyFullscreen();

  const scriptEl = document.querySelector<HTMLScriptElement>(
    'script[src*="telegram-web-app.js"]',
  );
  if (scriptEl && !activeTg) {
    scriptEl.addEventListener('load', applyFullscreen);
  }

  return () => {
    if (scriptEl) {
      scriptEl.removeEventListener('load', applyFullscreen);
    }
    if (activeTg && boundHandler && activeTg.offEvent) {
      activeTg.offEvent('fullscreenChanged', boundHandler);
      activeTg.offEvent('viewportChanged', boundHandler);
    }
  };
}
