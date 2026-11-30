import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteGalleryItem, upsertGalleryItem } from "@/lib/db";
import { revalidateAllSitePaths } from "@/lib/revalidate";
import type { GalleryItem } from "@/types/kkn";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Omit<GalleryItem, "id" | "createdAt"> & {
      id?: string;
      createdAt?: string;
    };
    const saved = await upsertGalleryItem(body);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan foto galeri." },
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
    return NextResponse.json({ error: "ID foto diperlukan." }, { status: 400 });
  }

  try {
    await deleteGalleryItem(id);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus foto." },
      { status: 500 }
    );
  }
}
