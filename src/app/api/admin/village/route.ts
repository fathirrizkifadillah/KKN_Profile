import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { updateVillageProfile } from "@/lib/db";
import { revalidateAllSitePaths } from "@/lib/revalidate";
import type { VillageProfile } from "@/types/kkn";

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as VillageProfile;
    const saved = await updateVillageProfile(body);
    revalidateAllSitePaths();
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan profil desa." },
      { status: 500 }
    );
  }
}
