"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Download, Smartphone, WifiOff, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const BANNER_DISMISS_KEY = "ecomcalc-install-banner-dismissed";

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let listenersAttached = false;
const pwaSubscribers = new Set<() => void>();

function notifyPwaSubscribers() {
  pwaSubscribers.forEach((cb) => cb());
}

function ensurePwaListeners() {
  if (typeof window === "undefined" || listenersAttached) return;
  listenersAttached = true;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    notifyPwaSubscribers();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    notifyPwaSubscribers();
  });
}

if (typeof window !== "undefined") {
  ensurePwaListeners();
}

function subscribePwaPrompt(callback: () => void) {
  ensurePwaListeners();
  pwaSubscribers.add(callback);
  return () => {
    pwaSubscribers.delete(callback);
  };
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function subscribeStandaloneStatus(callback: () => void) {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    mediaQuery.removeEventListener("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(nav.standalone)
  );
}

const bannerDismissSubscribers = new Set<() => void>();

function subscribeBannerDismiss(callback: () => void) {
  bannerDismissSubscribers.add(callback);
  return () => {
    bannerDismissSubscribers.delete(callback);
  };
}

function getBannerDismissedSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(BANNER_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function dismissBannerForSession() {
  try {
    window.sessionStorage.setItem(BANNER_DISMISS_KEY, "1");
  } catch {
    // Ignore restricted WebView storage errors
  }
  bannerDismissSubscribers.forEach((cb) => cb());
}

async function triggerNativeInstallPrompt(): Promise<boolean> {
  if (!deferredInstallPrompt) return false;
  const promptEvent = deferredInstallPrompt;
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    deferredInstallPrompt = null;
    notifyPwaSubscribers();
    return choice.outcome === "accepted";
  } catch {
    deferredInstallPrompt = null;
    notifyPwaSubscribers();
    return false;
  }
}

function InstallGuideModal({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isAndroid = /Android/i.test(ua);
  const isInAppWebView =
    isAndroid && /(wv|FBAN|FBAV|Instagram|Line|MicroMessenger)/i.test(ua);
  const isIos = /iPhone|iPad|iPod/i.test(ua);

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-guide-title"
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="install-guide-title"
                className="text-base font-extrabold text-slate-900"
              >
                Install EcomCalc on Your Phone
              </h2>
              <p className="text-xs text-slate-600">
                Free app — no Play Store account or login needed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="min-h-[40px] min-w-[40px] rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm text-slate-700">
          {isInAppWebView ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-950">
              <p className="font-bold">
                Opened inside WhatsApp, Instagram, or an in-app browser
              </p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed">
                <li>
                  Tap the <strong>⋮</strong> menu (top-right) and choose{" "}
                  <strong>Open in Chrome</strong> (or your phone browser).
                </li>
                <li>
                  Once open in Chrome, tap <strong>Install</strong> to add
                  EcomCalc to your Android Home Screen.
                </li>
              </ol>
            </div>
          ) : isAndroid ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50/75 p-3.5 text-teal-950">
              <p className="font-bold">How to install on Android:</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed">
                <li>
                  Tap the <strong>⋮</strong> menu (top-right in Chrome, or{" "}
                  <strong>≡</strong> bottom-right in Samsung Internet).
                </li>
                <li>
                  Tap <strong>Install app</strong> or{" "}
                  <strong>Add to Home screen</strong>.
                </li>
              </ol>
              <p className="mt-2 text-xs font-medium text-teal-900">
                Works offline after install — open anytime like a regular app.
              </p>
            </div>
          ) : isIos ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50/75 p-3.5 text-teal-950">
              <p className="font-bold">How to install on iPhone / Safari:</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed">
                <li>
                  Tap the <strong>Share</strong> icon in Safari.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            </div>
          ) : (
            <div className="rounded-xl border border-teal-200 bg-teal-50/75 p-3.5 text-teal-950">
              <p className="font-bold">Install as an app:</p>
              <p className="mt-1.5 text-xs leading-relaxed">
                Look for the <strong>Install</strong> icon in your browser&apos;s
                address bar, or open browser menu →{" "}
                <strong>Install EcomCalc</strong>. On Android phones, open this
                link in Chrome and tap <strong>⋮ → Install app</strong>.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Link copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-600" aria-hidden="true" />
                <span>Copy app link to open in Chrome / share</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function PwaRegistrar() {
  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => !navigator.onLine,
    () => false
  );
  const isStandalone = useSyncExternalStore(
    subscribeStandaloneStatus,
    getStandaloneSnapshot,
    () => false
  );
  const nativePrompt = useSyncExternalStore(
    subscribePwaPrompt,
    () => deferredInstallPrompt,
    () => null
  );
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in unsupported contexts
      });
    }
  }, []);

  const handleInstallClick = async () => {
    if (nativePrompt) {
      await triggerNativeInstallPrompt();
      return;
    }
    setGuideOpen(true);
  };

  if (!isOffline && isStandalone) {
    return null;
  }

  return (
    <>
      <div className="flex shrink-0 items-center gap-1.5">
        {isOffline && (
          <span
            title="Offline mode — calculator ready"
            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 sm:px-3 sm:text-xs"
          >
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Offline</span>
            <span className="hidden sm:inline">Offline ready</span>
          </span>
        )}
        {!isStandalone && (
          <button
            type="button"
            onClick={handleInstallClick}
            aria-label="Install EcomCalc app on your phone"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-teal-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Install</span>
            <span className="hidden sm:inline">Install app</span>
          </button>
        )}
      </div>

      {guideOpen && <InstallGuideModal onClose={() => setGuideOpen(false)} />}
    </>
  );
}

export function InstallAppBanner() {
  const isStandalone = useSyncExternalStore(
    subscribeStandaloneStatus,
    getStandaloneSnapshot,
    () => false
  );
  const nativePrompt = useSyncExternalStore(
    subscribePwaPrompt,
    () => deferredInstallPrompt,
    () => null
  );
  const dismissed = useSyncExternalStore(
    subscribeBannerDismiss,
    getBannerDismissedSnapshot,
    () => false
  );

  if (isStandalone || dismissed || !nativePrompt) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Install Android app prompt"
      className="border-b border-teal-800/20 bg-teal-900 px-3 py-2 text-white sm:hidden"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Smartphone className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
          <p className="truncate text-xs font-semibold">
            Install EcomCalc on your Android phone — works offline
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void triggerNativeInstallPrompt()}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-white px-3 py-1 text-xs font-extrabold text-teal-900 hover:bg-teal-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Install</span>
          </button>
          <button
            type="button"
            onClick={dismissBannerForSession}
            aria-label="Dismiss install banner"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-teal-100 hover:bg-teal-800 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
