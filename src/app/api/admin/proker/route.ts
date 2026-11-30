import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteProker, upsertProker } from "@/lib/db";
import { revalidateAllSitePaths } from "@/lib/revalidate";
import type { ProgramKerja } from "@/types/kkn";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Omit<ProgramKerja, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    };
    const saved = await upsertProker(body);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan program kerja." },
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
    return NextResponse.json({ error: "ID program kerja diperlukan." }, { status: 400 });
  }

  try {
    await deleteProker(id);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus program kerja." },
      { status: 500 }
    );
  }
}
