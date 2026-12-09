"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { InstagramLogo, MagnifyingGlass, UserCircleDashed } from "@phosphor-icons/react";
import { DIVISIONS } from "@/lib/seed-data";
import type { DivisionName, Member } from "@/types/kkn";

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function isLeaderRole(role: string): boolean {
  const lower = role.toLowerCase();
  return (
    lower.includes("koordinator") ||
    lower.includes("sekretaris") ||
    lower.includes("bendahara")
  );
}

export function TeamDirectory({
  members,
  showNpm,
}: {
  members: Member[];
  showNpm: boolean;
}) {
  const [selectedDivision, setSelectedDivision] = useState<"Semua" | DivisionName>("Semua");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of members) {
      map.set(m.division, (map.get(m.division) ?? 0) + 1);
    }
    return map;
  }, [members]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (selectedDivision !== "Semua" && m.division !== selectedDivision) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.major.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.npm.toLowerCase().includes(q) ||
        m.instagram.toLowerCase().includes(q)
      );
    });
  }, [members, selectedDivision, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-line pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedDivision("Semua")}
            className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
              selectedDivision === "Semua"
                ? "text-paper"
                : "border border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
            }`}
          >
            {selectedDivision === "Semua" ? (
              <motion.span
                layoutId="team-division-pill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 -z-10 rounded-full bg-maroon"
              />
            ) : null}
            <span>Semua ({members.length})</span>
          </button>
          {DIVISIONS.map((div) => {
            const active = selectedDivision === div;
            const shortLabel = div.replace(/^Divisi\s+/i, "");
            return (
              <button
                key={div}
                type="button"
                onClick={() => setSelectedDivision(div)}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
                  active
                    ? "text-paper"
                    : "border border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="team-division-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-full bg-maroon"
                  />
                ) : null}
                <span>
                  {shortLabel} ({counts.get(div) ?? 0})
                </span>
              </button>
            );
          })}
        </div>

        <label className="relative block w-full shrink-0 lg:w-80">
          <span className="sr-only">Cari anggota</span>
          <MagnifyingGlass
            size={18}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, prodi, atau NPM..."
            className="h-11 w-full rounded-full border border-line bg-surface pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted/70 focus:border-maroon focus:outline-none"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center">
          <p className="font-medium text-ink">Anggota tidak ditemukan</p>
          <p className="mt-1 text-sm text-ink-muted">
            Coba ganti kata kunci pencarian atau pilih divisi lain.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => {
            const leader = isLeaderRole(member.role);
            const igRaw = member.instagram.trim();
            const igMatch = igRaw.match(/instagram\.com\/([^/?#]+)/i);
            const igClean = (igMatch ? igMatch[1] : igRaw)
              .replace(/^@+/, "")
              .replace(/\/+$/, "")
              .trim();

            if (member.isVacant) {
              return (
                <article
                  key={member.id}
                  className="flex flex-col justify-between rounded-2xl border border-dashed border-line-strong bg-paper/70 p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface text-ink-muted">
                      <UserCircleDashed size={28} weight="light" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-ink-muted">
                        {member.role}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-ink-muted">
                        Slot Belum Terisi
                      </h3>
                      <p className="text-sm text-ink-muted">{member.division}</p>
                    </div>
                  </div>
                  <p className="mt-5 border-t border-line pt-3 text-xs text-ink-muted">
                    Data anggota untuk posisi ini dapat dilengkapi sewaktu-waktu
                    melalui Portal Admin Pengurus.
                  </p>
                </article>
              );
            }

            return (
              <motion.article
                key={member.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
                className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-line-strong"
              >
                <div>
                  <div className="flex items-start gap-4">
                    {member.photoUrl ? (
                      <img
                        src={member.photoUrl}
                        alt={`Foto ${member.name}`}
                        className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-line"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-semibold ${
                          leader
                            ? "bg-maroon text-paper"
                            : "bg-sage-tint text-sage-deep"
                        }`}
                      >
                        {getInitials(member.name)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold ${
                          leader ? "text-maroon" : "text-sage-deep"
                        }`}
                      >
                        {member.role}
                      </p>
                      <h3 className="mt-0.5 truncate font-display text-lg font-semibold text-ink">
                        {member.name}
                      </h3>
                      <p className="truncate text-sm text-ink-muted">
                        {member.major}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-muted">Divisi</dt>
                      <dd className="truncate text-right font-medium text-ink">
                        {member.division.replace(/^Divisi\s+/i, "")}
                      </dd>
                    </div>
                    {showNpm ? (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-ink-muted">NPM</dt>
                        <dd className="font-mono-num text-right text-ink">
                          {member.npm}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </div>

                <div className="mt-5 border-t border-line pt-3.5">
                  {igClean ? (
                    <a
                      href={`https://www.instagram.com/${igClean}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-maroon/20 bg-maroon-tint/50 px-3.5 py-1.5 text-xs font-medium text-maroon transition-colors hover:border-maroon hover:bg-maroon hover:text-paper"
                    >
                      <InstagramLogo size={15} weight="bold" />
                      <span>@{igClean}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-xs text-ink-muted">
                      <InstagramLogo size={15} />
                      <span>Akun Instagram belum ditautkan</span>
                    </span>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
