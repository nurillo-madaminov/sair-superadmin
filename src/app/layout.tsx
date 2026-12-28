import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans, Onest } from "next/font/google";
import type { ReactNode } from "react";
import { Gate } from "@/features/Gate";
import { LocaleProvider } from "@/features/Locale";
import "./globals.css";

// No generated fallback fonts for these two: they have no Cyrillic, and the
// fallback would take Russian text before it reaches Onest.
const dmSans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-dm-sans", adjustFontFallback: false });
const bricolage = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-bricolage", adjustFontFallback: false });
const onest = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-onest" });

export const metadata: Metadata = { title: "Sair · admin", robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" className={`${dmSans.variable} ${bricolage.variable} ${onest.variable}`}>
      <body>
        <LocaleProvider>
          <Gate>{children}</Gate>
        </LocaleProvider>
      </body>
    </html>
  );
}
