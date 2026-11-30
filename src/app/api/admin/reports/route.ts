import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteReport, upsertReport } from "@/lib/db";
import { revalidateAllSitePaths } from "@/lib/revalidate";
import type { ReportDoc } from "@/types/kkn";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Omit<ReportDoc, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    };
    const saved = await upsertReport(body);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan laporan." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID laporan diperlukan." }, { status: 400 });
  }

  try {
    await deleteReport(id);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus laporan." },
      { status: 500 }
    );
  }
}
