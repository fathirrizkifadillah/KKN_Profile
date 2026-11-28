"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LockKey, SignIn } from "@phosphor-icons/react";

export function AdminLoginForm({ isSupabase }: { isSupabase: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("kknunsildesamuncang@gmail.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal masuk ke Portal Admin.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Koneksi gagal. Periksa server lalu coba lagi.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="admin-email" className="block text-sm font-medium text-ink">
          Email Pengurus
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="kknunsildesamuncang@gmail.com"
          className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-maroon focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="admin-password" className="block text-sm font-medium text-ink">
          Kata Sandi
        </label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Masukkan kata sandi admin"
          className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-maroon focus:outline-none"
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-maroon px-4 text-sm font-semibold text-paper transition-colors hover:bg-maroon-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        <SignIn size={18} weight="bold" />
        <span>{loading ? "Memverifikasi..." : "Masuk ke Dashboard"}</span>
      </button>

      {!isSupabase ? (
        <div className="rounded-xl border border-line bg-paper p-3.5 text-xs text-ink-muted">
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <LockKey size={14} className="text-maroon" />
            <span>Mode Pengembangan Lokal Aktif</span>
          </p>
          <p className="mt-1">
            Email resmi pengurus:{" "}
            <code className="font-mono-num text-ink">
              kknunsildesamuncang@gmail.com
            </code>
            <br />
            Sandi default:{" "}
            <code className="font-mono-num text-ink">kkn111muncang2026</code>
          </p>
          <p className="mt-1 text-[11px]">
            Saat variabel Supabase diisi di `.env.local`, autentikasi otomatis
            beralih ke Supabase Auth.
          </p>
        </div>
      ) : null}
    </form>
  );
}
