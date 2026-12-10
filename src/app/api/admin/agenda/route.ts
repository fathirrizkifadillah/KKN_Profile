import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDatabase, updateSettings } from "@/lib/db";
import { revalidateAllSitePaths } from "@/lib/revalidate";
import type { DailyAgendaEntry } from "@/types/kkn";

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { dailyAgenda?: DailyAgendaEntry[] };
    if (!Array.isArray(body.dailyAgenda)) {
      return NextResponse.json(
        { error: "Format data agenda harian tidak valid." },
        { status: 400 }
      );
    }

    const cleaned: DailyAgendaEntry[] = body.dailyAgenda
      .map((entry) => ({
        date: String(entry.date || "").trim(),
        activities: Array.isArray(entry.activities)
          ? entry.activities.map((a) => String(a).trim()).filter(Boolean)
          : [],
        ...(entry.tag ? { tag: entry.tag } : {}),
        ...(entry.note?.trim() ? { note: entry.note.trim() } : {}),
      }))
      .filter((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && entry.activities.length > 0)
      .sort((a, b) => a.date.localeCompare(b.date));

    const db = await getDatabase();
    const saved = await updateSettings({
      ...db.settings,
      dailyAgenda: cleaned,
    });
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true, data: saved.dailyAgenda ?? [] });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan agenda kegiatan harian.",
      },
      { status: 500 }
    );
  }
}
