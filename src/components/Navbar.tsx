"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { List, X } from "@phosphor-icons/react";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import type { SiteSettings } from "@/types/kkn";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/tim", label: "Tim KKN" },
  { href: "/desa", label: "Desa Muncang" },
  { href: "/proker", label: "Program Kerja" },
  { href: "/dokumentasi", label: "Dokumentasi" },
  { href: "/laporan", label: "Laporan" },
];

export function Navbar({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
    setOpen(false);
  }, [pathname]);

  const currentRoute = pendingHref ?? pathname;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          prefetch={true}
          className="group flex min-w-0 items-center gap-2.5 focus-visible:rounded-lg sm:gap-3"
          onClick={() => {
            if (pathname !== "/") setPendingHref("/");
            setOpen(false);
          }}
        >
          <span className="flex shrink-0 items-center gap-1.5">
            <img
              src="/images/logo-unsil.png"
              alt="Logo Universitas Siliwangi"
              className="hidden h-7 w-7 object-contain transition-transform duration-300 group-hover:scale-105 sm:block"
            />
            <img
              src="/images/logo-blu.png"
              alt="Logo Badan Layanan Umum"
              className="hidden h-7 w-7 object-contain transition-transform duration-300 group-hover:scale-105 sm:block"
            />
            <img
              src="/images/logo-kelompok.png"
              alt="Logo KKN 111 Desa Muncang"
              className="h-9 w-9 object-contain transition-transform duration-300 group-hover:rotate-6 sm:h-10 sm:w-10"
            />
          </span>
          <div className="min-w-0 leading-tight">
            <span className="block truncate font-display text-base font-semibold tracking-tight text-maroon sm:text-lg">
              {settings.shortName}
            </span>
            <span className="block truncate text-[11px] text-ink-muted sm:text-xs">
              {settings.villageName}, {settings.districtName}
            </span>
          </div>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? currentRoute === "/"
                : currentRoute.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  if (pathname !== item.href) setPendingHref(item.href);
                }}
                className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? "text-paper" : "text-ink-muted hover:text-ink"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-maroon"
                  />
                ) : null}
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/kontak"
            prefetch={true}
            onClick={() => {
              if (pathname !== "/kontak") setPendingHref("/kontak");
            }}
            className={`ml-2 rounded-full border px-4 py-2 text-sm font-medium transition-all active:scale-[0.97] ${
              currentRoute.startsWith("/kontak")
                ? "border-maroon bg-maroon text-paper"
                : "border-maroon/30 bg-surface/90 text-maroon hover:border-maroon hover:bg-maroon-tint"
            }`}
          >
            Kontak
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={open}
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-ink active:scale-95 lg:hidden"
        >
          {open ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
        </button>
      </div>

      {pendingHref ? (
        <div
          aria-hidden="true"
          className="h-0.5 w-full overflow-hidden bg-maroon-tint"
        >
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "100%" }}
            transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }}
            className="h-full w-1/2 bg-maroon"
          />
        </div>
      ) : null}

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-line bg-surface lg:hidden"
          >
            <nav
              className="flex flex-col gap-1.5 px-4 py-4"
              aria-label="Navigasi seluler"
            >
              {[...NAV_ITEMS, { href: "/kontak", label: "Kontak & Posko" }].map(
                (item) => {
                  const isActive =
                    item.href === "/"
                      ? currentRoute === "/"
                      : currentRoute.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={true}
                      onClick={() => {
                        if (pathname !== item.href) setPendingHref(item.href);
                        setOpen(false);
                      }}
                      className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-maroon text-paper"
                          : "text-ink hover:bg-paper"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                }
              )}
              <PwaInstallButton
                variant="mobile-nav"
                onAfterClick={() => setOpen(false)}
              />
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
