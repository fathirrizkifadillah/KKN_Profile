import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const db = await getDatabase();
  return NextResponse.json(
    { session, data: db },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
