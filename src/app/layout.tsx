import type { Metadata } from "next";
import { Karla, Noto_Sans_Devanagari, Playfair_Display } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const karla = Karla({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-karla",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-playfair",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["500", "600", "700"],
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  title: "Hotel Jatra · हॉटेल जत्रा | Family Restaurant, Nighoj, Parner",
  description:
    "Authentic Maharashtrian thalis, live no-login family table booking, full menu card, home delivery via WhatsApp, and Google Maps directions — Nighoj, Parner, Ahilyanagar.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${karla.variable} ${playfair.variable} ${devanagari.variable}`}>
      <body className="bg-ivory text-ink font-sans antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
