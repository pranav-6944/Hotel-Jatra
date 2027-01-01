import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Flame, HeartHandshake, Sparkles } from "lucide-react";
import { getPublicSettings } from "@/lib/reservations-service";
import { MobileStickyBar, SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Hotel Jatra (हॉटेल जत्रा) on Parner Road (MH SH 51), Nighoj — authentic Maharashtrian thalis, family dining, and warm hospitality near Ranjankhalge.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const settings = await getPublicSettings();

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
              Our Heritage · निघोज, पारनेर
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-ink sm:text-5xl">
              Warmth of a Maharashtrian Feast, Right on Parner Road.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              <strong>{settings.name} ({settings.marathiName})</strong> stands near Mulika Devi College on Maharashtra State Highway 51 (Parner Road) in Nighoj, Ahilyanagar. We built our dining hall around one simple promise: fresh spices, generous family portions, and fast hospitality until midnight.
            </p>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              Whether your family is visiting the famous <strong>Ranjankhalge (Nighoj Potholes)</strong>, praying at <strong>Malganga Devi Temple</strong>, or celebrating a birthday together, our AC, Family Hall, Garden, and Celebration zones make everyone feel at home.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/book"
                className="inline-flex min-h-11 items-center rounded-full bg-crimson px-6 text-sm font-bold text-white"
              >
                Book Live Table
              </Link>
              <Link
                href="/menu"
                className="inline-flex min-h-11 items-center rounded-full border border-ink px-6 text-sm font-bold text-ink"
              >
                Explore Menu Card
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-border-warm shadow-xl">
            <img
              src="/images/family-dining.webp"
              alt="Hotel Jatra family dining atmosphere"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-3 sm:mt-16 sm:gap-5 lg:grid-cols-4">
          {[
            { icon: Flame, title: "Village Kala Masala", desc: "Roasted daily for signature Mutton & Chicken Thalis." },
            { icon: HeartHandshake, title: "Family & Kids Friendly", desc: "Pure-veg favorites, paneer curries & mild spice options." },
            { icon: Sparkles, title: "Celebration Spaces", desc: "Tables ready for 2 to 20+ guests for birthdays & dinners." },
            { icon: Compass, title: "Prime SH-51 Stop", desc: "Easy access & parking near Mulika Devi College, Nighoj." },
          ].map((c) => (
            <div key={c.title} className="rounded-2xl border border-border-warm bg-card p-5 shadow-sm">
              <c.icon className="h-6 w-6 text-crimson" aria-hidden="true" />
              <h2 className="mt-3 font-display text-xl font-bold text-ink">{c.title}</h2>
              <p className="mt-1.5 text-sm text-ink-muted">{c.desc}</p>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
      <MobileStickyBar settings={settings} />
    </>
  );
}
