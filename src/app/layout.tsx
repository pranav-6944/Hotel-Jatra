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

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://hotel-jatra.pranavlamkhade21.workers.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Hotel Jatra (हॉटेल जत्रा), Nighoj | Best Family Restaurant in Parner, Ahilyanagar",
    template: "%s | Hotel Jatra, Nighoj",
  },
  description:
    "Hotel Jatra (हॉटेल जत्रा) near Mulika Devi College, Parner Road (MH SH 51), Nighoj, Ahilyanagar — authentic Mutton & Chicken Thalis, pure-veg family dining, zero-login live table booking, WhatsApp home delivery & open till midnight.",
  keywords: [
    "Hotel Jatra",
    "Hotel Jatra Nighoj",
    "हॉटेल जत्रा निघोज",
    "best hotel in Nighoj",
    "top hotels in Nighoj",
    "family restaurant Nighoj",
    "restaurant near Nighoj Potholes",
    "Ranjankhalge restaurant",
    "Parner Ahilyanagar hotel",
    "Maharashtrian mutton thali Nighoj",
    "chicken thali Parner",
    "home delivery Nighoj",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Hotel Jatra, Nighoj",
    title: "Hotel Jatra (हॉटेल जत्रा) — Family Restaurant & Thali House, Nighoj",
    description:
      "Authentic Maharashtrian thalis, live zero-login table booking, WhatsApp home delivery & directions near Mulika Devi College, Nighoj, Parner, Ahilyanagar.",
    images: [{ url: "/images/hero-feast.jpg", width: 1400, height: 933, alt: "Hotel Jatra Maharashtrian feast" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hotel Jatra, Nighoj — Family Dining & Live Table Booking",
    description:
      "Book a family table live without login, browse full menu & order home delivery on WhatsApp — Parner Road (SH 51), Nighoj.",
    images: ["/images/hero-feast.jpg"],
  },
  other: {
    "geo.region": "IN-MH",
    "geo.placename": "Nighoj, Parner, Ahilyanagar",
  },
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
