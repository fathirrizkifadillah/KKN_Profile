import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { upsertWeeklyReport } from "@/lib/db";
import { revalidateAllSitePaths } from "@/lib/revalidate";
import type { WeeklyReport } from "@/types/kkn";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Omit<WeeklyReport, "updatedAt"> & {
      updatedAt?: string;
    };
    const saved = await upsertWeeklyReport(body);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan laporan mingguan.",
      },
      { status: 500 }
    );
  }
}
