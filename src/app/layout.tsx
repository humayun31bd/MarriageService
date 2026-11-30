import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";
import { getLang } from "@/lib/i18n-server";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://marriage.arggbd.com"),
  title: "ARGG Marriage Media | Trusted Bangladeshi Marriage Media, Verified Bride & Groom",
  description:
    "Find verified brides and grooms in Bangladesh and abroad. Every profile interviewed. Contact details never public. Search by age, religion, district and profession. Register free.",
  keywords: ["marriage media", "marriage media Bangladesh", "Bangladeshi matrimony", "bride", "groom", "patro", "patri", "ঘটক", "ম্যারেজ মিডিয়া"],
  openGraph: { type: "website", siteName: "ARGG Marriage Media", locale: "en_BD" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${geistSans.variable} ${geistMono.variable} ${bengali.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col" style={{ fontFamily: "var(--font-geist-sans), var(--font-bengali), system-ui, sans-serif" }}>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "LocalBusiness", name: "ARGG Marriage Media",
            url: "https://marriage.arggbd.com", telephone: "+8801700000000", email: "marriage@arggbd.com",
            address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
            areaServed: "Bangladesh",
          }) }}
        />
      </body>
    </html>
  );
}
