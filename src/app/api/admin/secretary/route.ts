import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getDatabase, updateSettings } from "@/lib/db";
import { revalidateAllSitePaths } from "@/lib/revalidate";
import type { SecretaryArchiveData, SecretaryRecord } from "@/types/kkn";

function getArchive(raw?: Partial<SecretaryArchiveData>): SecretaryArchiveData {
  return {
    nextLetterSeq:
      typeof raw?.nextLetterSeq === "number" && raw.nextLetterSeq >= 1
        ? raw.nextLetterSeq
        : 2,
    records: Array.isArray(raw?.records) ? raw.records : [],
  };
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      record?: Omit<SecretaryRecord, "id" | "createdAt"> & {
        id?: string;
        createdAt?: string;
      };
      incrementLetterSeq?: boolean;
      nextLetterSeq?: number;
    };

    const db = await getDatabase();
    const archive = getArchive(db.settings.secretary);

    if (typeof body.nextLetterSeq === "number" && body.nextLetterSeq >= 1) {
      archive.nextLetterSeq = Math.floor(body.nextLetterSeq);
    }

    let savedRecord: SecretaryRecord | null = null;
    if (body.record) {
      const incomingId = body.record.id?.trim();
      savedRecord = {
        ...body.record,
        id: incomingId || `sec-${crypto.randomBytes(4).toString("hex")}`,
        createdAt:
          body.record.createdAt || new Date().toISOString().slice(0, 10),
      };

      const exists = archive.records.some((r) => r.id === savedRecord!.id);
      archive.records = exists
        ? archive.records.map((r) =>
            r.id === savedRecord!.id ? savedRecord! : r
          )
        : [savedRecord, ...archive.records];

      if (body.incrementLetterSeq) {
        archive.nextLetterSeq += 1;
      }
    }

    await updateSettings({
      ...db.settings,
      secretary: archive,
    });
    revalidateAllSitePaths();

    return NextResponse.json({
      ok: true,
      data: archive,
      record: savedRecord,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menyimpan arsip sekretaris.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      publicSummary?: boolean;
      driveUrl?: string;
      nextLetterSeq?: number;
    };

    const db = await getDatabase();
    const archive = getArchive(db.settings.secretary);

    if (typeof body.nextLetterSeq === "number" && body.nextLetterSeq >= 1) {
      archive.nextLetterSeq = Math.floor(body.nextLetterSeq);
    }

    if (body.id) {
      archive.records = archive.records.map((r) =>
        r.id === body.id
          ? {
              ...r,
              ...(typeof body.publicSummary === "boolean"
                ? { publicSummary: body.publicSummary }
                : {}),
              ...(typeof body.driveUrl === "string"
                ? { driveUrl: body.driveUrl }
                : {}),
            }
          : r
      );
    }

    await updateSettings({
      ...db.settings,
      secretary: archive,
    });
    revalidateAllSitePaths();

    return NextResponse.json({ ok: true, data: archive });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal memperbarui arsip sekretaris.",
      },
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
    return NextResponse.json(
      { error: "ID catatan diperlukan." },
      { status: 400 }
    );
  }

  try {
    const db = await getDatabase();
    const archive = getArchive(db.settings.secretary);
    archive.records = archive.records.filter((r) => r.id !== id);

    await updateSettings({
      ...db.settings,
      secretary: archive,
    });
    revalidateAllSitePaths();

    return NextResponse.json({ ok: true, data: archive });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menghapus catatan arsip.",
      },
      { status: 500 }
    );
  }
}
