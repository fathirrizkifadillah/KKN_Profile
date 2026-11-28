import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { getAdminSession } from "@/lib/auth";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portal Admin Pengurus",
};

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const db = await getDatabase();
  return <AdminWorkspace initialDb={db} session={session} />;
}
