import type { ProgramTier, ProkerStatus } from "@/types/kkn";

export const PROGRAM_TIERS: ProgramTier[] = [
  "Program Utama (50%)",
  "Program Pendukung (40%)",
  "Program Tambahan (10%)",
];

export const PROKER_STATUS_OPTIONS: ProkerStatus[] = [
  "Pra-KKN",
  "Belum Berjalan",
  "Sedang Berjalan",
  "Selesai",
  "Gagal / Tidak Jadi",
];

const META_BUDGET_PREFIX = "__meta__:budget=";
const META_SOURCE_PREFIX = "__meta__:source=";

export function resolveProgramTier(category?: string | null): ProgramTier {
  const lower = (category ?? "").trim().toLowerCase();
  if (lower.includes("tambahan") || lower.includes("10%")) {
    return "Program Tambahan (10%)";
  }
  if (lower.includes("pendukung") || lower.includes("40%")) {
    return "Program Pendukung (40%)";
  }
  return "Program Utama (50%)";
}

export function normalizeProkerStatus(status?: string | null): ProkerStatus {
  const s = (status ?? "").trim();
  if (s === "Direncanakan") return "Belum Berjalan";
  if (s === "Berjalan") return "Sedang Berjalan";
  if (
    s === "Pra-KKN" ||
    s === "Belum Berjalan" ||
    s === "Sedang Berjalan" ||
    s === "Selesai" ||
    s === "Gagal / Tidak Jadi"
  ) {
    return s;
  }
  return "Belum Berjalan";
}

export function encodeProkerObjectives(
  objectives: string[],
  budget?: string,
  budgetSource?: string
): string[] {
  const clean = objectives
    .map((o) => o.trim())
    .filter(
      (o) =>
        o.length > 0 &&
        !o.startsWith(META_BUDGET_PREFIX) &&
        !o.startsWith(META_SOURCE_PREFIX)
    );

  const b = (budget ?? "").trim();
  const s = (budgetSource ?? "").trim();
  if (b) clean.push(`${META_BUDGET_PREFIX}${b}`);
  if (s) clean.push(`${META_SOURCE_PREFIX}${s}`);
  return clean;
}

export function decodeProkerObjectives(raw?: unknown): {
  objectives: string[];
  budget: string;
  budgetSource: string;
} {
  const arr = Array.isArray(raw) ? raw.map((x) => String(x)) : [];
  const objectives: string[] = [];
  let budget = "";
  let budgetSource = "";

  for (const entry of arr) {
    if (entry.startsWith(META_BUDGET_PREFIX)) {
      budget = entry.slice(META_BUDGET_PREFIX.length).trim();
    } else if (entry.startsWith(META_SOURCE_PREFIX)) {
      budgetSource = entry.slice(META_SOURCE_PREFIX.length).trim();
    } else if (entry.trim()) {
      objectives.push(entry);
    }
  }

  return { objectives, budget, budgetSource };
}
