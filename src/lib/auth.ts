import crypto from "crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";

const SESSION_COOKIE = "kkn111_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSession {
  email: string;
  mode: "supabase" | "local";
}

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "kkn111-muncang-unsil-2026-dev-secret-change-in-prod"
  );
}

function getLocalCredentials() {
  return {
    email: (process.env.ADMIN_EMAIL || "kknunsildesamuncang@gmail.com")
      .trim()
      .toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "kkn111muncang2026",
  };
}

function signToken(payload: { email: string; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { email: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (typeof parsed?.email !== "string" || typeof parsed?.exp !== "number") {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.email) {
        return { email: user.email, mode: "supabase" };
      }
      return null;
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const parsed = verifyToken(token);
  if (!parsed) return null;
  return { email: parsed.email, mode: "local" };
}

export async function loginAdmin(
  emailInput: string,
  passwordInput: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const email = emailInput.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: passwordInput,
    });

    if (error || !data.user?.email) {
      return {
        ok: false,
        error: "Email atau kata sandi Supabase tidak sesuai.",
      };
    }

    return {
      ok: true,
      session: { email: data.user.email, mode: "supabase" },
    };
  }

  const creds = getLocalCredentials();
  const passwordMatches =
    passwordInput.length === creds.password.length &&
    crypto.timingSafeEqual(Buffer.from(passwordInput), Buffer.from(creds.password));

  if (email !== creds.email || !passwordMatches) {
    return {
      ok: false,
      error: "Email atau kata sandi admin tidak sesuai.",
    };
  }

  const exp = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const token = signToken({ email: creds.email, exp });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return {
    ok: true,
    session: { email: creds.email, mode: "local" },
  };
}

export async function logoutAdmin(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
