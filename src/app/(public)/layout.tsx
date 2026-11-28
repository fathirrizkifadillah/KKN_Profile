import { Footer } from "@/components/Footer";
import { LivingAmbientBackground } from "@/components/motion/LivingAmbientBackground";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { Navbar } from "@/components/Navbar";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const db = await getDatabase();

  return (
    <MotionProvider>
      <div className="relative flex min-h-[100dvh] flex-col bg-paper text-ink">
        <LivingAmbientBackground />
        <div className="relative z-10 flex min-h-[100dvh] flex-col">
          <Navbar settings={db.settings} />
          <main className="flex-1">{children}</main>
          <Footer settings={db.settings} />
        </div>
      </div>
    </MotionProvider>
  );
}
