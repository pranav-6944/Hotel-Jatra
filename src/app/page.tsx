import Link from "next/link";
import { ArrowRight, CalendarCheck, Flame, MapPin, Truck, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getLiveFloorStatus, getPublicSettings } from "@/lib/reservations-service";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { HeroParallax } from "@/components/HeroParallax";
import { Reveal } from "@/components/MotionProvider";
import { SignatureCarousel } from "@/components/SignatureCarousel";
import { GoogleReviewCard } from "@/components/GoogleReviewCard";
import { SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, floor, signatureDishes] = await Promise.all([
    getPublicSettings(),
    getLiveFloorStatus(),
    prisma.menuItem.findMany({
      where: { isAvailable: true, isSignature: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        marathiName: true,
        description: true,
        priceInr: true,
        dietType: true,
        spiceLevel: true,
      },
    }),
  ]);

  const zones = Array.from(
    floor.tables.reduce((map, t) => {
      const cur = map.get(t.zone) ?? { total: 0, empty: 0 };
      cur.total += 1;
      if (t.liveStatus === "EMPTY") cur.empty += 1;
      map.set(t.zone, cur);
      return map;
    }, new Map<string, { total: number; empty: number }>())
  );

  return (
    <>
      <SiteHeader settings={settings} />
      <main>
        {/* 1. Hero */}
        <HeroParallax settings={settings} />

        {/* 2. Live Table Availability Strip */}
        <section className="border-b border-border-warm bg-sand py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                  Live Status From Our Floor
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                  {floor.summary.empty} of {floor.summary.total} Tables Empty Right Now
                </h2>
              </div>
              <Link
                href="/book"
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-espresso px-5 text-sm font-bold text-brass-light transition hover:-translate-y-0.5"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                Open Live Floor Map
              </Link>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {zones.map(([zone, counts]) => (
                <Link
                  key={zone}
                  href="/book"
                  className="group flex items-center justify-between rounded-2xl border border-border-warm bg-card p-4 shadow-sm transition hover:-translate-y-1 hover:border-emerald-600"
                >
                  <div>
                    <div className="text-sm font-bold text-ink">{zone}</div>
                    <div className="mt-0.5 text-xs font-semibold text-emerald-700">
                      {counts.empty} empty · {counts.total} total
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-ink-muted transition group-hover:translate-x-1 group-hover:text-emerald-700" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Signature Dishes Carousel */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                    House Favorites
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
                    Signature Maharashtrian Thalis
                  </h2>
                </div>
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-crimson hover:underline"
                >
                  View Full Menu Card <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <SignatureCarousel dishes={signatureDishes} />
            </Reveal>
          </div>
        </section>

        {/* 4. Heritage & Family Hospitality */}
        <section className="bg-sand py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <Reveal>
              <div className="grid grid-cols-12 items-end gap-4">
                <div className="col-span-7 overflow-hidden rounded-3xl border border-border-warm shadow-xl">
                  <img
                    src="/images/family-dining.jpg"
                    alt="Warm modern dining hall interior at Hotel Jatra"
                    className="aspect-[4/5] w-full object-cover transition duration-700 hover:scale-105"
                  />
                </div>
                <div className="col-span-5 overflow-hidden rounded-3xl border border-border-warm shadow-xl">
                  <img
                    src="/images/thali-card.jpg"
                    alt="Traditional thali served on teakwood table"
                    className="aspect-[4/3] w-full object-cover transition duration-700 hover:scale-105"
                  />
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                About Hotel Jatra
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
                Built for Families, Celebrations &amp; Late-Night Travelers
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-muted">
                Situated on Parner Road (MH SH 51) near Molika Devi College in Nighoj,{" "}
                <strong>{settings.name}</strong> serves freshly ground village masala thalis alongside mild pure-veg comfort food — a favorite stop near Nighoj&apos;s famous Ranjankhalge (Potholes) and Malganga Devi Temple.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Flame, title: "Fresh Kala Masala", desc: "Authentic spice blends & hot bhakri." },
                  { icon: Users, title: "Large Family Tables", desc: "AC, Hall, Garden & Celebration seating." },
                  { icon: Truck, title: "WhatsApp Home Delivery", desc: "Quick parcel & local delivery desk." },
                  { icon: MapPin, title: "Easy Highway Parking", desc: "Parner Road (SH 51), Nighoj." },
                ].map((f) => (
                  <div key={f.title} className="flex gap-3 rounded-2xl border border-border-warm bg-card p-4">
                    <f.icon className="mt-0.5 h-5 w-5 shrink-0 text-crimson" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-bold text-ink">{f.title}</h3>
                      <p className="text-xs text-ink-muted">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/about"
                  className="inline-flex min-h-11 items-center rounded-full border border-ink px-6 text-sm font-bold text-ink transition hover:bg-espresso hover:text-brass-light"
                >
                  Read Our Story
                </Link>
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    `Namaskar ${settings.name}! I'd like to inquire about Home Delivery / Celebration Table.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center rounded-full bg-whatsapp px-6 text-sm font-bold text-white transition hover:bg-whatsapp-hover"
                >
                  Order Home Delivery
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 5. Community Highlights & Direct Google Maps Review */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-8">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                  Guest Reviews &amp; Ratings
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
                  Loved by Nighoj Families — Share Your Review
                </h2>
              </div>
              <GoogleReviewCard settings={settings} />
            </Reveal>
          </div>
        </section>

        {/* 6. Compact Map & Call-to-Action */}
        <section className="bg-espresso py-14 text-ivory">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-5">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brass-light">
                Visit Us Tonight
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                {settings.addressLine1}
              </h2>
              <p className="mt-2 text-sm text-ivory/80">{settings.addressLine2}</p>
              <p className="mt-1 text-sm font-semibold text-brass-light">{settings.hoursDisplay}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/book"
                  className="inline-flex min-h-11 items-center rounded-full bg-brass-light px-5 text-sm font-bold text-espresso"
                >
                  Book Live Table
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center rounded-full border border-ivory/30 px-5 text-sm font-bold text-ivory hover:border-brass-light hover:text-brass-light"
                >
                  Contact &amp; Directions
                </Link>
              </div>
            </div>
            <div className="overflow-hidden rounded-3xl border border-brass-light/25 lg:col-span-7">
              <iframe
                title="Google Map of Hotel Jatra, Nighoj"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={settings.googleMapsEmbedUrl}
                className="h-72 w-full border-0 sm:h-80"
              />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
    </>
  );
}
