import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { PwaProvider } from "@/components/PwaProvider";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_SHORT_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#4A141C",
  width: "device-width",
  initialScale: 1,
};

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_SHORT_NAME}`,
  },
  description:
    "Portal resmi profil, dokumentasi kegiatan harian, program kerja, peta digital, dan Profil Desa Muncang 2026 Kecamatan Sodonghilir, Kabupaten Tasikmalaya oleh KKN Kelompok 111 Universitas Siliwangi.",
  keywords: [
    "KKN 111 Desa Muncang",
    "KKN Universitas Siliwangi",
    "KKN Unsil 2026",
    "Desa Muncang",
    "Kecamatan Sodonghilir",
    "Kabupaten Tasikmalaya",
    "Profil Desa Muncang 2026",
    "Muncang Berdaya",
    "BUMDes Mekar Mandiri Muncang",
    "Peta Digital Desa Muncang",
  ],
  authors: [{ name: "KKN Kelompok 111 Desa Muncang — Universitas Siliwangi" }],
  creator: "KKN Kelompok 111 Desa Muncang",
  publisher: "KKN Kelompok 111 Desa Muncang — Universitas Siliwangi",
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icons/icon-192x192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KKN 111 Muncang",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description:
      "Ruang dokumentasi, program kerja, peta digital, dan profil resmi Desa Muncang, Kec. Sodonghilir, Kab. Tasikmalaya oleh KKN Kelompok 111 Universitas Siliwangi (2026).",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Lanskap Desa Muncang — KKN Kelompok 111 Universitas Siliwangi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description:
      "Portal resmi KKN Kelompok 111 Universitas Siliwangi di Desa Muncang, Kec. Sodonghilir, Kab. Tasikmalaya.",
    images: [DEFAULT_OG_IMAGE],
  },
  ...(googleVerification
    ? {
        verification: {
          google: googleVerification,
        },
      }
    : {}),
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ["KKN 111 Muncang", "KKN Unsil 111 Desa Muncang"],
      inLanguage: "id-ID",
      description:
        "Portal profil, dokumentasi kegiatan, program kerja, dan Profil Desa Muncang 2026 oleh KKN Kelompok 111 Universitas Siliwangi.",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "KKN Kelompok 111 Desa Muncang — Universitas Siliwangi",
      alternateName: "KKN 111 Muncang",
      url: SITE_URL,
      logo: `${SITE_URL}/images/logo-kelompok.png`,
      email: "kknunsildesamuncang@gmail.com",
      sameAs: [
        "https://www.instagram.com/kkn111.muncang/",
        "https://www.tiktok.com/@kkn111.muncang",
        "https://peta-muncang.vedora.my.id/",
      ],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Desa Muncang, Kecamatan Sodonghilir",
        addressRegion: "Kabupaten Tasikmalaya, Jawa Barat",
        addressCountry: "ID",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen antialiased selection:bg-maroon selection:text-paper"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        <PwaProvider>{children}</PwaProvider>
      </body>
    </html>
  );
}
