"use client";

import { DeviceMobile, DownloadSimple } from "@phosphor-icons/react";
import { usePwaInstall } from "@/components/PwaProvider";

export function PwaInstallButton({
  variant = "footer",
  onAfterClick,
}: {
  variant?: "footer" | "mobile-nav" | "admin";
  onAfterClick?: () => void;
}) {
  const { mounted, isInstalled, hasNativePrompt, triggerInstall } =
    usePwaInstall();

  if (!mounted || isInstalled) return null;

  const label = hasNativePrompt ? "Pasang Aplikasi" : "Pasang di HP";

  const handleClick = () => {
    onAfterClick?.();
    void triggerInstall();
  };

  if (variant === "mobile-nav") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-maroon/30 bg-maroon-tint/60 px-4 py-3 text-sm font-semibold text-maroon transition-colors hover:bg-maroon-tint"
      >
        {hasNativePrompt ? (
          <DownloadSimple size={17} weight="bold" />
        ) : (
          <DeviceMobile size={17} weight="bold" />
        )}
        <span>{label}</span>
      </button>
    );
  }

  if (variant === "admin") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon/30 bg-maroon-tint/50 px-2.5 text-xs font-semibold text-maroon hover:bg-maroon-tint sm:px-3"
      >
        {hasNativePrompt ? (
          <DownloadSimple size={15} weight="bold" />
        ) : (
          <DeviceMobile size={15} weight="bold" />
        )}
        <span className="hidden md:inline">{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-paper/30 bg-paper/10 px-4 py-2 text-xs font-medium text-paper transition-colors hover:bg-paper/20"
    >
      {hasNativePrompt ? (
        <DownloadSimple size={15} weight="bold" />
      ) : (
        <DeviceMobile size={15} weight="bold" />
      )}
      <span>{label}</span>
    </button>
  );
}
