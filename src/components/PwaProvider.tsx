"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DeviceMobile,
  DotsThreeVertical,
  Export,
  PlusSquare,
  X,
} from "@phosphor-icons/react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type DevicePlatform = "ios" | "android" | "desktop";

interface PwaContextValue {
  mounted: boolean;
  isInstalled: boolean;
  hasNativePrompt: boolean;
  platform: DevicePlatform;
  triggerInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  mounted: false,
  isInstalled: false,
  hasNativePrompt: false,
  platform: "desktop",
  triggerInstall: async () => {},
});

export function usePwaInstall() {
  return useContext(PwaContext);
}

function detectPlatform(): DevicePlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIos) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const iosStandalone = (
    window.navigator as Navigator & { standalone?: boolean }
  ).standalone;
  return Boolean(mediaStandalone || iosStandalone);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<DevicePlatform>("desktop");
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    setPlatform(detectPlatform());
    setIsInstalled(detectStandalone());

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore SW registration failure on restricted browsers/in-app webviews
      });
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setGuideOpen(false);
    };

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
    const onDisplayModeChange = () => setIsInstalled(detectStandalone());

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    mediaQuery?.addEventListener?.("change", onDisplayModeChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
      mediaQuery?.removeEventListener?.("change", onDisplayModeChange);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
          setDeferredPrompt(null);
          return;
        }
      } catch {
        // Fall through to clean manual guide if prompt failed
      }
    }
    setGuideOpen(true);
  }, [deferredPrompt]);

  const value = useMemo<PwaContextValue>(
    () => ({
      mounted,
      isInstalled,
      hasNativePrompt: Boolean(deferredPrompt),
      platform,
      triggerInstall,
    }),
    [mounted, isInstalled, deferredPrompt, platform, triggerInstall]
  );

  return (
    <PwaContext.Provider value={value}>
      {children}

      {guideOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 backdrop-blur-xs sm:items-center"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 text-ink shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/icon-192x192.png"
                  alt="Ikon KKN 111 Desa Muncang"
                  className="h-11 w-11 shrink-0 rounded-2xl border border-line object-contain"
                />
                <div>
                  <h2
                    id="pwa-guide-title"
                    className="font-display text-lg font-semibold text-maroon"
                  >
                    Pasang KKN 111 di Layar Utama
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {platform === "ios"
                      ? "Panduan singkat untuk iPhone / iPad (Safari)"
                      : platform === "android"
                        ? "Panduan singkat untuk Android (Chrome)"
                        : "Panduan singkat untuk Browser Laptop / HP"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Tutup panduan pasang aplikasi"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-ink-muted hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>

            {platform === "ios" ? (
              <ol className="mt-5 space-y-3 text-sm leading-relaxed text-ink">
                <li className="flex items-start gap-3">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                    1
                  </span>
                  <span>
                    Pastikan tautan ini dibuka lewat <strong>Safari</strong>{" "}
                    (bukan browser di dalam WhatsApp/Instagram).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                    2
                  </span>
                  <span className="flex flex-wrap items-center gap-1">
                    Ketuk ikon <strong>Bagikan (Share)</strong>{" "}
                    <Export
                      size={16}
                      weight="bold"
                      className="inline text-maroon"
                    />{" "}
                    di bilah bawah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                    3
                  </span>
                  <span className="flex flex-wrap items-center gap-1">
                    Geser ke bawah, pilih{" "}
                    <strong>Tambah ke Layar Utama</strong>{" "}
                    <PlusSquare
                      size={16}
                      weight="bold"
                      className="inline text-maroon"
                    />{" "}
                    lalu ketuk <strong>Tambah</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm leading-relaxed text-ink">
                <li className="flex items-start gap-3">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                    1
                  </span>
                  <span>
                    Pastikan halaman ini dibuka di <strong>Google Chrome</strong>{" "}
                    atau <strong>Edge</strong> (jika dari WhatsApp/IG, pilih{" "}
                    <em>Buka di browser</em>).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                    2
                  </span>
                  <span className="flex flex-wrap items-center gap-1">
                    Ketuk menu titik tiga{" "}
                    <DotsThreeVertical
                      size={16}
                      weight="bold"
                      className="inline text-maroon"
                    />{" "}
                    di pojok kanan atas browser.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-xs font-semibold text-maroon ring-1 ring-line">
                    3
                  </span>
                  <span className="flex flex-wrap items-center gap-1">
                    Pilih <strong>Instal aplikasi</strong> atau{" "}
                    <strong>Tambahkan ke layar utama</strong>{" "}
                    <DeviceMobile
                      size={16}
                      weight="bold"
                      className="inline text-maroon"
                    />
                    .
                  </span>
                </li>
              </ol>
            )}

            <div className="mt-6 flex justify-end border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="h-9 cursor-pointer rounded-full bg-maroon px-5 text-xs font-semibold text-paper hover:bg-maroon-soft"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </PwaContext.Provider>
  );
}
