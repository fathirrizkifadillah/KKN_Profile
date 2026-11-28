import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAdminSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 shadow-xs sm:p-8">
        <div className="flex items-center gap-3">
          <img
            src="/images/logo-kelompok.png"
            alt="Logo KKN 111 Desa Muncang"
            className="h-11 w-11 object-contain"
          />
          <div>
            <h1 className="text-lg font-bold tracking-tight text-ink">
              Portal Admin Pengurus
            </h1>
            <p className="text-xs text-ink-muted">
              KKN Kelompok 111 Desa Muncang
            </p>
          </div>
        </div>

        <div className="mt-6">
          <AdminLoginForm isSupabase={isSupabaseConfigured()} />
        </div>

        <div className="mt-6 border-t border-line pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-ink-muted hover:text-maroon"
          >
            Kembali ke halaman publik
          </Link>
        </div>
      </div>
    </div>
  );
}
