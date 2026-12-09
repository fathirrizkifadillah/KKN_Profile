import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { normalizeLocationValue } from "@/lib/location";
import {
  decodeProkerObjectives,
  encodeProkerObjectives,
  normalizeProkerStatus,
  resolveProgramTier,
} from "@/lib/proker-format";
import { INITIAL_DB } from "@/lib/seed-data";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";
import type {
  GalleryItem,
  JournalEntry,
  KknDatabase,
  Member,
  ProgramKerja,
  ReportDoc,
  SiteSettings,
  VillageProfile,
  WeeklyReport,
} from "@/types/kkn";

const LOCAL_DB_PATH = path.join(process.cwd(), "data", "kkn-db.json");

function cloneInitialDb(): KknDatabase {
  return JSON.parse(JSON.stringify(INITIAL_DB)) as KknDatabase;
}

function ensurePraKknWeekly(
  rows: WeeklyReport[],
  fallbackRows: WeeklyReport[]
): WeeklyReport[] {
  const hasPra = rows.some((r) => r.weekNumber === 0);
  if (hasPra) {
    return [...rows].sort((a, b) => a.weekNumber - b.weekNumber);
  }
  const praSeed = fallbackRows.find((r) => r.weekNumber === 0);
  return praSeed
    ? [praSeed, ...rows].sort((a, b) => a.weekNumber - b.weekNumber)
    : [...rows].sort((a, b) => a.weekNumber - b.weekNumber);
}

async function readLocalDb(): Promise<KknDatabase> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<KknDatabase>;
    const fallback = cloneInitialDb();
    return {
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      members: parsed.members ?? fallback.members,
      proker: (parsed.proker ?? fallback.proker).map((p) => {
        const decoded = decodeProkerObjectives(p.objectives);
        return {
          ...p,
          category: resolveProgramTier(p.category),
          status: normalizeProkerStatus(p.status),
          pic: p.pic ?? "",
          targetAudience: p.targetAudience ?? "Masyarakat Desa Muncang",
          output: p.output ?? "",
          weeks: Array.isArray(p.weeks) && p.weeks.length > 0 ? p.weeks : ["Pra-KKN"],
          days: Array.isArray(p.days) ? p.days : [1, 2, 3],
          praKkn: typeof p.praKkn === "boolean" ? p.praKkn : true,
          budget: p.budget ?? decoded.budget,
          budgetSource: p.budgetSource ?? decoded.budgetSource,
          objectives: decoded.objectives,
        };
      }),
      journals: parsed.journals ?? fallback.journals,
      gallery: parsed.gallery ?? fallback.gallery,
      reports: parsed.reports ?? fallback.reports,
      weeklyReports: ensurePraKknWeekly(
        parsed.weeklyReports ?? fallback.weeklyReports,
        fallback.weeklyReports
      ),
      village: { ...fallback.village, ...(parsed.village ?? {}) },
    };
  } catch {
    const seeded = cloneInitialDb();
    await writeLocalDb(seeded);
    return seeded;
  }
}

async function writeLocalDb(data: KknDatabase): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf8");
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

async function getSupabaseReadClient() {
  if (isSupabaseAdminConfigured()) {
    return createServiceSupabase();
  }
  return createServerSupabase();
}

let supabaseSeedChecked = false;

async function ensureSupabaseSeeded(): Promise<void> {
  if (supabaseSeedChecked || !isSupabaseAdminConfigured()) return;
  try {
    const supabase = createServiceSupabase();
    const { data: existing } = await supabase
      .from("site_settings")
      .select("id")
      .eq("id", "default")
      .maybeSingle();

    if (existing) {
      supabaseSeedChecked = true;
      return;
    }

    const seed = cloneInitialDb();
    const now = new Date().toISOString();

    await Promise.all([
      supabase.from("site_settings").upsert(
        { id: "default", data: seed.settings, updated_at: now },
        { onConflict: "id", ignoreDuplicates: true }
      ),
      supabase.from("village_profile").upsert(
        { id: "default", data: seed.village, updated_at: now },
        { onConflict: "id", ignoreDuplicates: true }
      ),
      supabase.from("members").upsert(
        seed.members.map((m) => ({
          id: m.id,
          sort_order: m.order,
          name: m.name,
          npm: m.npm,
          role: m.role,
          division: m.division,
          major: m.major,
          instagram: m.instagram,
          photo_url: m.photoUrl,
          is_vacant: m.isVacant,
          updated_at: now,
        })),
        { onConflict: "id", ignoreDuplicates: true }
      ),
      supabase.from("program_kerja").upsert(
        seed.proker.map((p) => ({
          id: p.id,
          title: p.title,
          category: p.category,
          division: p.division,
          pic: p.pic,
          target_audience: p.targetAudience,
          output: p.output,
          weeks: p.weeks,
          days: p.days,
          pra_kkn: p.praKkn,
          status: p.status,
          progress: p.progress,
          target_location: p.targetLocation,
          schedule: p.schedule,
          summary: p.summary,
          objectives: p.objectives,
          created_at: p.createdAt,
          updated_at: now,
        })),
        { onConflict: "id", ignoreDuplicates: true }
      ),
      supabase.from("journal_entries").upsert(
        seed.journals.map((j) => ({
          id: j.id,
          title: j.title,
          entry_date: j.date,
          location: j.location,
          author: j.author,
          category: j.category,
          summary: j.summary,
          content: j.content,
          cover_image: j.coverImage,
          created_at: j.createdAt,
          updated_at: now,
        })),
        { onConflict: "id", ignoreDuplicates: true }
      ),
      supabase.from("gallery_items").upsert(
        seed.gallery.map((g) => ({
          id: g.id,
          title: g.title,
          caption: g.caption,
          location: g.location,
          category: g.category,
          image_url: g.imageUrl,
          taken_date: g.takenDate,
          created_at: g.createdAt,
          updated_at: now,
        })),
        { onConflict: "id", ignoreDuplicates: true }
      ),
      supabase.from("report_docs").upsert(
        seed.reports.map((r) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          description: r.description,
          file_url: r.fileUrl,
          published_date: r.publishedDate,
          file_size_label: r.fileSizeLabel,
          status: r.status,
          created_at: r.createdAt,
          updated_at: now,
        })),
        { onConflict: "id", ignoreDuplicates: true }
      ),
      supabase.from("weekly_reports").upsert(
        seed.weeklyReports.map((w) => ({
          id: w.id,
          week_number: w.weekNumber,
          period_range: w.periodRange,
          participant_count: w.participantCount,
          programs_executed: w.programsExecuted,
          achievement_level: w.achievementLevel,
          obstacles_and_solutions: w.obstaclesAndSolutions,
          sign_date: w.signDate,
          status: w.status,
          updated_at: now,
        })),
        { onConflict: "id", ignoreDuplicates: true }
      ),
    ]);

    supabaseSeedChecked = true;
  } catch {
    // Allow retry on next request if schema hasn't been created yet
  }
}

export async function getDatabase(): Promise<KknDatabase> {
  if (!isSupabaseConfigured()) {
    return readLocalDb();
  }

  try {
    await ensureSupabaseSeeded();
    const supabase = await getSupabaseReadClient();
    const [
      settingsRes,
      villageRes,
      membersRes,
      prokerRes,
      journalsRes,
      galleryRes,
      reportsRes,
      weeklyRes,
    ] = await Promise.all([
      supabase.from("site_settings").select("data").eq("id", "default").maybeSingle(),
      supabase.from("village_profile").select("data").eq("id", "default").maybeSingle(),
      supabase.from("members").select("*").order("sort_order", { ascending: true }),
      supabase.from("program_kerja").select("*").order("created_at", { ascending: false }),
      supabase.from("journal_entries").select("*").order("entry_date", { ascending: false }),
      supabase.from("gallery_items").select("*").order("taken_date", { ascending: false }),
      supabase.from("report_docs").select("*").order("published_date", { ascending: false }),
      supabase.from("weekly_reports").select("*").order("week_number", { ascending: true }),
    ]);

    const fallback = cloneInitialDb();

    const members: Member[] =
      !membersRes.error && Array.isArray(membersRes.data)
        ? membersRes.data.map((row) => ({
            id: row.id,
            order: row.sort_order ?? 0,
            name: row.name,
            npm: row.npm ?? "",
            role: row.role,
            division: row.division,
            major: row.major ?? "",
            instagram: row.instagram ?? "",
            photoUrl: row.photo_url ?? "",
            isVacant: Boolean(row.is_vacant),
          }))
        : fallback.members;

    const proker: ProgramKerja[] =
      !prokerRes.error && Array.isArray(prokerRes.data)
        ? prokerRes.data.map((row) => {
            const decoded = decodeProkerObjectives(row.objectives);
            return {
              id: row.id,
              title: row.title,
              category: resolveProgramTier(row.category),
              division: row.division,
              pic: row.pic ?? "",
              targetAudience: row.target_audience ?? "Masyarakat Desa Muncang",
              output: row.output ?? "",
              weeks: Array.isArray(row.weeks) ? row.weeks : ["Pra-KKN"],
              days: Array.isArray(row.days) ? row.days : [],
              praKkn: typeof row.pra_kkn === "boolean" ? row.pra_kkn : true,
              status: normalizeProkerStatus(row.status),
              progress: row.progress ?? 0,
              targetLocation: row.target_location ?? "Desa Muncang",
              schedule: row.schedule ?? "",
              budget: decoded.budget,
              budgetSource: decoded.budgetSource,
              summary: row.summary ?? "",
              objectives: decoded.objectives,
              createdAt: row.created_at ?? "",
            };
          })
        : fallback.proker;

    const journals: JournalEntry[] =
      !journalsRes.error && Array.isArray(journalsRes.data)
        ? journalsRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            date: row.entry_date,
            location: row.location ?? "Desa Muncang",
            author: row.author ?? "Tim KKN 111",
            category: row.category ?? "Kegiatan",
            summary: row.summary ?? "",
            content: row.content ?? "",
            coverImage: row.cover_image ?? "",
            createdAt: row.created_at ?? "",
          }))
        : fallback.journals;

    const gallery: GalleryItem[] =
      !galleryRes.error && Array.isArray(galleryRes.data)
        ? galleryRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            caption: row.caption ?? "",
            location: row.location ?? "Desa Muncang",
            category: row.category ?? "Lanskap Desa",
            imageUrl: row.image_url,
            takenDate: row.taken_date,
            createdAt: row.created_at ?? "",
          }))
        : fallback.gallery;

    const reports: ReportDoc[] =
      !reportsRes.error && Array.isArray(reportsRes.data)
        ? reportsRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            category: row.category,
            description: row.description ?? "",
            fileUrl: row.file_url ?? "",
            publishedDate: row.published_date,
            fileSizeLabel: row.file_size_label ?? "",
            status: row.status ?? "Segera Terbit",
            createdAt: row.created_at ?? "",
          }))
        : fallback.reports;

    const weeklyReports: WeeklyReport[] =
      !weeklyRes.error && Array.isArray(weeklyRes.data) && weeklyRes.data.length > 0
        ? ensurePraKknWeekly(
            weeklyRes.data.map((row) => ({
              id: row.id,
              weekNumber: row.week_number ?? 1,
              periodRange: row.period_range ?? "",
              participantCount: row.participant_count ?? 17,
              programsExecuted: row.programs_executed ?? "Belum ada",
              achievementLevel: row.achievement_level ?? "Belum ada",
              obstaclesAndSolutions: row.obstacles_and_solutions ?? "Belum ada",
              signDate: row.sign_date ?? "",
              status: row.status === "Final" ? "Final" : "Draft",
              updatedAt: String(row.updated_at ?? "").slice(0, 10),
            })),
            fallback.weeklyReports
          )
        : fallback.weeklyReports;

    return {
      settings: settingsRes.data?.data
        ? { ...fallback.settings, ...(settingsRes.data.data as Partial<SiteSettings>) }
        : fallback.settings,
      village: villageRes.data?.data
        ? { ...fallback.village, ...(villageRes.data.data as Partial<VillageProfile>) }
        : fallback.village,
      members,
      proker,
      journals,
      gallery,
      reports,
      weeklyReports,
    };
  } catch {
    return readLocalDb();
  }
}

export async function updateSettings(next: SiteSettings): Promise<SiteSettings> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase
      .from("site_settings")
      .upsert({ id: "default", data: next, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return next;
  }

  const db = await readLocalDb();
  db.settings = next;
  await writeLocalDb(db);
  return next;
}

export async function updateVillageProfile(next: VillageProfile): Promise<VillageProfile> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase
      .from("village_profile")
      .upsert({ id: "default", data: next, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return next;
  }

  const db = await readLocalDb();
  db.village = next;
  await writeLocalDb(db);
  return next;
}

function normalizeInstagramHandle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const urlMatch = trimmed.match(/instagram\.com\/([^/?#]+)/i);
  const handle = urlMatch ? urlMatch[1] : trimmed;
  return handle.replace(/^@+/, "").replace(/\/+$/, "").trim();
}

export async function upsertMember(input: Omit<Member, "id"> & { id?: string }): Promise<Member> {
  const member: Member = {
    ...input,
    id: input.id && input.id.trim() ? input.id : createId("m"),
    instagram: normalizeInstagramHandle(input.instagram),
  };

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("members").upsert({
      id: member.id,
      sort_order: member.order,
      name: member.name,
      npm: member.npm,
      role: member.role,
      division: member.division,
      major: member.major,
      instagram: member.instagram,
      photo_url: member.photoUrl,
      is_vacant: member.isVacant,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return member;
  }

  const db = await readLocalDb();
  const idx = db.members.findIndex((m) => m.id === member.id);
  if (idx >= 0) {
    db.members[idx] = member;
  } else {
    db.members.push(member);
  }
  db.members.sort((a, b) => a.order - b.order);
  await writeLocalDb(db);
  return member;
}

export async function deleteMember(id: string): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("members").delete().eq("id", id);
    if (error) throw new Error(error.message);

    // Re-sequence remaining sort_order cleanly (1..N)
    const { data: remaining } = await supabase
      .from("members")
      .select("id")
      .order("sort_order", { ascending: true });

    if (remaining && remaining.length > 0) {
      const now = new Date().toISOString();
      await Promise.all(
        remaining.map((row, idx) =>
          supabase
            .from("members")
            .update({ sort_order: idx + 1, updated_at: now })
            .eq("id", row.id)
        )
      );
    }
    return;
  }

  const db = await readLocalDb();
  db.members = db.members
    .filter((m) => m.id !== id)
    .sort((a, b) => a.order - b.order)
    .map((m, idx) => ({ ...m, order: idx + 1 }));
  await writeLocalDb(db);
}

export async function upsertProker(
  input: Omit<ProgramKerja, "id" | "createdAt"> & { id?: string; createdAt?: string }
): Promise<ProgramKerja> {
  const item: ProgramKerja = {
    ...input,
    category: resolveProgramTier(input.category),
    status: normalizeProkerStatus(input.status),
    targetLocation: normalizeLocationValue(input.targetLocation) || "Desa Muncang",
    budget: (input.budget ?? "").trim(),
    budgetSource: (input.budgetSource ?? "").trim(),
    objectives: Array.isArray(input.objectives) ? input.objectives : [],
    id: input.id && input.id.trim() ? input.id : createId("pk"),
    createdAt: input.createdAt || new Date().toISOString().slice(0, 10),
  };

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("program_kerja").upsert({
      id: item.id,
      title: item.title,
      category: item.category,
      division: item.division,
      pic: item.pic,
      target_audience: item.targetAudience,
      output: item.output,
      weeks: item.weeks,
      days: item.days,
      pra_kkn: item.praKkn,
      status: item.status,
      progress: item.progress,
      target_location: item.targetLocation,
      schedule: item.schedule,
      summary: item.summary,
      objectives: encodeProkerObjectives(
        item.objectives,
        item.budget,
        item.budgetSource
      ),
      created_at: item.createdAt,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return item;
  }

  const db = await readLocalDb();
  const idx = db.proker.findIndex((p) => p.id === item.id);
  if (idx >= 0) db.proker[idx] = item;
  else db.proker.unshift(item);
  await writeLocalDb(db);
  return item;
}

export async function deleteProker(id: string): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("program_kerja").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  db.proker = db.proker.filter((p) => p.id !== id);
  await writeLocalDb(db);
}

export async function upsertJournal(
  input: Omit<JournalEntry, "id" | "createdAt"> & { id?: string; createdAt?: string }
): Promise<JournalEntry> {
  const item: JournalEntry = {
    ...input,
    location: normalizeLocationValue(input.location) || "Desa Muncang",
    id: input.id && input.id.trim() ? input.id : createId("jr"),
    createdAt: input.createdAt || new Date().toISOString().slice(0, 10),
  };

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("journal_entries").upsert({
      id: item.id,
      title: item.title,
      entry_date: item.date,
      location: item.location,
      author: item.author,
      category: item.category,
      summary: item.summary,
      content: item.content,
      cover_image: item.coverImage,
      created_at: item.createdAt,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return item;
  }

  const db = await readLocalDb();
  const idx = db.journals.findIndex((j) => j.id === item.id);
  if (idx >= 0) db.journals[idx] = item;
  else db.journals.unshift(item);
  db.journals.sort((a, b) => b.date.localeCompare(a.date));
  await writeLocalDb(db);
  return item;
}

export async function deleteJournal(id: string): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("journal_entries").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  db.journals = db.journals.filter((j) => j.id !== id);
  await writeLocalDb(db);
}

export async function upsertGalleryItem(
  input: Omit<GalleryItem, "id" | "createdAt"> & { id?: string; createdAt?: string }
): Promise<GalleryItem> {
  const item: GalleryItem = {
    ...input,
    location: normalizeLocationValue(input.location) || "Desa Muncang",
    id: input.id && input.id.trim() ? input.id : createId("gl"),
    createdAt: input.createdAt || new Date().toISOString().slice(0, 10),
  };

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("gallery_items").upsert({
      id: item.id,
      title: item.title,
      caption: item.caption,
      location: item.location,
      category: item.category,
      image_url: item.imageUrl,
      taken_date: item.takenDate,
      created_at: item.createdAt,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return item;
  }

  const db = await readLocalDb();
  const idx = db.gallery.findIndex((g) => g.id === item.id);
  if (idx >= 0) db.gallery[idx] = item;
  else db.gallery.unshift(item);
  db.gallery.sort((a, b) => b.takenDate.localeCompare(a.takenDate));
  await writeLocalDb(db);
  return item;
}

export async function deleteGalleryItem(id: string): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("gallery_items").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  db.gallery = db.gallery.filter((g) => g.id !== id);
  await writeLocalDb(db);
}

export async function upsertReport(
  input: Omit<ReportDoc, "id" | "createdAt"> & { id?: string; createdAt?: string }
): Promise<ReportDoc> {
  const item: ReportDoc = {
    ...input,
    id: input.id && input.id.trim() ? input.id : createId("rp"),
    createdAt: input.createdAt || new Date().toISOString().slice(0, 10),
  };

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("report_docs").upsert({
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      file_url: item.fileUrl,
      published_date: item.publishedDate,
      file_size_label: item.fileSizeLabel,
      status: item.status,
      created_at: item.createdAt,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return item;
  }

  const db = await readLocalDb();
  const idx = db.reports.findIndex((r) => r.id === item.id);
  if (idx >= 0) db.reports[idx] = item;
  else db.reports.unshift(item);
  await writeLocalDb(db);
  return item;
}

export async function deleteReport(id: string): Promise<void> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("report_docs").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await readLocalDb();
  db.reports = db.reports.filter((r) => r.id !== id);
  await writeLocalDb(db);
}

export async function upsertWeeklyReport(
  input: Omit<WeeklyReport, "updatedAt"> & { updatedAt?: string }
): Promise<WeeklyReport> {
  const item: WeeklyReport = {
    ...input,
    id: input.id && input.id.trim() ? input.id : `wk-0${input.weekNumber}`,
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceSupabase();
    const { error } = await supabase.from("weekly_reports").upsert({
      id: item.id,
      week_number: item.weekNumber,
      period_range: item.periodRange,
      participant_count: item.participantCount,
      programs_executed: item.programsExecuted,
      achievement_level: item.achievementLevel,
      obstacles_and_solutions: item.obstaclesAndSolutions,
      sign_date: item.signDate,
      status: item.status,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return item;
  }

  const db = await readLocalDb();
  const idx = db.weeklyReports.findIndex((w) => w.id === item.id);
  if (idx >= 0) db.weeklyReports[idx] = item;
  else db.weeklyReports.push(item);
  db.weeklyReports.sort((a, b) => a.weekNumber - b.weekNumber);
  await writeLocalDb(db);
  return item;
}
