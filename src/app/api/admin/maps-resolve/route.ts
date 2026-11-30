import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  extractCoordsFromMapsUrl,
  extractPlaceFromMapsUrl,
} from "@/lib/location";

const ALLOWED_REDIRECT_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "maps.google.com",
  "www.google.com",
  "google.com",
  "maps.google.co.id",
  "www.google.co.id",
]);

function isAllowedMapsHost(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    return (
      u.protocol === "https:" &&
      ALLOWED_REDIRECT_HOSTS.has(u.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { url?: string };
    const initialUrl = String(body.url || "").trim();
    if (!isAllowedMapsHost(initialUrl)) {
      return NextResponse.json(
        { error: "Tautan harus berupa URL resmi Google Maps." },
        { status: 400 }
      );
    }

    let currentUrl = initialUrl;
    for (let hop = 0; hop < 4; hop++) {
      const res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(4000),
      });
      const location = res.headers.get("location");
      if (
        res.status >= 300 &&
        res.status < 400 &&
        location &&
        isAllowedMapsHost(new URL(location, currentUrl).toString())
      ) {
        currentUrl = new URL(location, currentUrl).toString();
        continue;
      }
      break;
    }

    return NextResponse.json({
      ok: true,
      resolvedUrl: currentUrl,
      placeName: extractPlaceFromMapsUrl(currentUrl),
      coords: extractCoordsFromMapsUrl(currentUrl),
    });
  } catch {
    return NextResponse.json(
      { error: "Tidak dapat mengurai tautan pendek saat ini." },
      { status: 422 }
    );
  }
}
