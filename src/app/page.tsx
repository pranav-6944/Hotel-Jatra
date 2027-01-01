import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  CalendarCheck,
  Clock,
  Compass,
  Flame,
  Landmark,
  MapPin,
  PartyPopper,
  Quote,
  Star,
  Truck,
  Users,
} from "lucide-react";
import { getLiveFloorStatus, getMenuCatalog, getPublicSettings } from "@/lib/reservations-service";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { getGalleryData } from "@/lib/gallery-service";
import { GalleryCarousel } from "@/components/GalleryCarousel";
import { HeroParallax } from "@/components/HeroParallax";
import { Reveal } from "@/components/MotionProvider";
import { SignatureCarousel } from "@/components/SignatureCarousel";
import { MobileStickyBar, SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://hotel-jatra.pranavlamkhade21.workers.dev";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [settings, floor, catalog, gallery] = await Promise.all([
    getPublicSettings(),
    getLiveFloorStatus(),
    getMenuCatalog({ onlyAvailable: true, onlySignature: true }),
    getGalleryData(),
  ]);

  const signatureDishes = catalog.items;
  const zones = Array.from(
    floor.tables.reduce((map, t) => {
      const cur = map.get(t.zone) ?? { total: 0, empty: 0 };
      cur.total += 1;
      if (t.liveStatus === "EMPTY") cur.empty += 1;
      map.set(t.zone, cur);
      return map;
    }, new Map<string, { total: number; empty: number }>())
  );

  const testimonials = [
    {
      quote:
        "Hot bhakri and authentic kala masala Mutton Thali right after visiting Ranjankhalge. Clean family seating and zero rush.",
      marathi: "रांजणखळगे पाहून परतताना गरमागरम भाकरी आणि झणझणीत काळा मसाला मटण थाळीची अप्रतिम चव मिळाली.",
      guest: "Weekend Family Guest",
      trip: "Pune → Nighoj Trip",
      rating: 5,
    },
    {
      quote:
        "Checking empty tables live without making an account saved our whole group time on Sunday night. Quick service till late evening.",
      marathi: "लॉगिन न करता लाईव्ह रिकामे टेबल पाहून बुक करता आलं, त्यामुळे कुटुंबासोबत वेळ वाचला.",
      guest: "Group Diner",
      trip: "Family Celebration",
      rating: 5,
    },
    {
      quote:
        "Easy parking on Parner Road, mild pure-veg dishes for elders and kids, and Special Maswadi Thali that everyone loved.",
      marathi: "पारनेर रोडवर सहज पार्किंग, लहान मुलांसाठी व वडीलधाऱ्यांसाठी मस्त शुद्ध शाकाहारी पर्याय आणि स्पेशल मासवडी थाळी!",
      guest: "Regular Visitor",
      trip: "Ahilyanagar → Parner Route",
      rating: 5,
    },
  ];

  const nighojStops = [
    {
      icon: Compass,
      title: "Ranjankhalge (Potholes)",
      marathi: "निघोज रांजणखळगे",
      desc: "Popular weekend stop for travelers heading to or returning from Nighoj's natural rock potholes.",
    },
    {
      icon: Landmark,
      title: "Malganga Devi Temple",
      marathi: "मळगंगा देवी मंदिर",
      desc: "Comfortable family dining stop after temple darshan, with both pure-veg and spicy Maharashtrian thalis.",
    },
    {
      icon: PartyPopper,
      title: "Birthdays & Group Tables",
      marathi: "फॅमिली आणि वाढदिवस सेलिब्रेशन",
      desc: "Spacious AC, Main Hall, and Garden tables ready for family get-togethers and WhatsApp pre-bookings.",
    },
    {
      icon: Clock,
      title: "Open Late Till Midnight",
      marathi: "रात्री उशिरापर्यंत सुरू",
      desc: "Convenient Parner Road (MH SH 51) stop near Mulika Devi College with easy parking for highway travelers.",
    },
  ];

  const faqs = [
    {
      q: "Where is Hotel Jatra located in Nighoj?",
      a: `${settings.addressLine1}, ${settings.addressLine2} — right on the route to Nighoj Ranjankhalge (Potholes) and Malganga Devi Temple.`,
    },
    {
      q: "Do families need to log in to book a table?",
      a: `No login or account is needed. Visit our Table Booking page, tap any green empty table for the next ${settings.maxAdvanceHours} hours, enter your name and mobile number, and confirm directly on WhatsApp.`,
    },
    {
      q: "What is Hotel Jatra famous for?",
      a: "Jatra Special Mutton & Gavran Chicken Thalis, Special Maswadi Thali, fresh kala masala curries, Pithla Bhakri, Veg & Non-Veg Handis, and Biryani Specials.",
    },
    {
      q: "Does Hotel Jatra offer Home Delivery in Nighoj?",
      a: `Yes — ${settings.homeDeliveryNote}. Add dishes on our Menu Card and send your order directly on WhatsApp.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: `${settings.name} (${settings.marathiName})`,
        inLanguage: ["en-IN", "mr-IN"],
      },
      {
        "@type": "Restaurant",
        "@id": `${SITE_URL}/#restaurant`,
        name: settings.name,
        alternateName: settings.marathiName,
        description:
          "Authentic Maharashtrian family restaurant and thali house near Mulika Devi College, Parner Road (MH SH 51), Nighoj, Ahilyanagar.",
        image: [
          `${SITE_URL}/images/hero-feast.webp`,
          `${SITE_URL}/images/thali-overhead.webp`,
          `${SITE_URL}/images/family-dining.webp`,
        ],
        servesCuisine: ["Maharashtrian", "Indian", "Family Dining"],
        priceRange: "₹₹",
        currenciesAccepted: "INR",
        paymentAccepted: "Cash, UPI",
        telephone: settings.phoneTel,
        hasMenu: `${SITE_URL}/menu`,
        hasMap: settings.googleMapsUrl,
        areaServed: [
          { "@type": "City", name: "Nighoj" },
          { "@type": "AdministrativeArea", name: "Parner, Ahilyanagar, Maharashtra" },
        ],
        address: {
          "@type": "PostalAddress",
          streetAddress: settings.addressLine1,
          addressLocality: "Nighoj, Parner",
          addressRegion: "Maharashtra",
          addressCountry: "IN",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: settings.rating,
          reviewCount: settings.reviewCount.replace(/\D/g, "") || "400",
        },
        url: SITE_URL,
        acceptsReservations: "True",
        potentialAction: [
          {
            "@type": "ReserveAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: `${SITE_URL}/book`,
            },
            result: { "@type": "FoodEstablishmentReservation", name: "Reserve a Table" },
          },
          {
            "@type": "OrderAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: `${SITE_URL}/menu?view=grid`,
            },
            deliveryMethod: ["http://purl.org/goodrelations/v1#DeliveryModeOwnFleet"],
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader settings={settings} />
      <main>
        <HeroParallax settings={settings} />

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

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
              {zones.map(([zone, counts]) => (
                <Link
                  key={zone}
                  href="/book"
                  className="group flex items-center justify-between rounded-2xl border border-border-warm bg-card p-3 sm:p-4 shadow-sm transition hover:-translate-y-1 hover:border-emerald-600"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-ink sm:text-sm">{zone}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-emerald-700 sm:text-xs">
                      {counts.empty}/{counts.total} empty
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:translate-x-1 group-hover:text-emerald-700" />
                </Link>
              ))}
            </div>
          </div>
        </section>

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
                  href="/menu?view=book"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-crimson hover:underline"
                >
                  Open Menu Book (Flipbook) <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <SignatureCarousel dishes={signatureDishes} />
            </Reveal>
          </div>
        </section>

        <section className="bg-sand py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <Reveal>
              <div className="grid grid-cols-12 items-end gap-4">
                <div className="col-span-7 overflow-hidden rounded-3xl border border-border-warm shadow-xl">
                  <img
                    src="/images/family-dining.webp"
                    alt="Warm modern dining hall interior at Hotel Jatra"
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover transition duration-700 hover:scale-105"
                  />
                </div>
                <div className="col-span-5 overflow-hidden rounded-3xl border border-border-warm shadow-xl">
                  <img
                    src="/images/thali-card.webp"
                    alt="Traditional thali served on teakwood table"
                    loading="lazy"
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
                Situated on Parner Road (MH SH 51) near Mulika Devi College in Nighoj,{" "}
                <strong>{settings.name}</strong> serves freshly ground village masala thalis alongside mild pure-veg comfort food — a favorite stop near Nighoj&apos;s famous Ranjankhalge (Potholes) and Malganga Devi Temple.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3">
                {[
                  { icon: Flame, title: "Fresh Kala Masala", desc: "Authentic spice blends & hot bhakri." },
                  { icon: Users, title: "Large Family Tables", desc: "AC, Hall, Garden & Celebration seating." },
                  { icon: Truck, title: "WhatsApp Home Delivery", desc: "Quick parcel & local delivery desk." },
                  { icon: MapPin, title: "Easy Highway Parking", desc: "Parner Road (SH 51), Nighoj." },
                ].map((f) => (
                  <div key={f.title} className="flex flex-col gap-1.5 rounded-2xl border border-border-warm bg-card p-3 sm:flex-row sm:gap-3 sm:p-4">
                    <f.icon className="h-5 w-5 shrink-0 text-crimson sm:mt-0.5" aria-hidden="true" />
                    <div>
                      <h3 className="text-xs font-bold text-ink sm:text-sm">{f.title}</h3>
                      <p className="text-[11px] leading-snug text-ink-muted sm:text-xs">{f.desc}</p>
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

        {/* Guest Testimonials — compact swipe strip on mobile, 3-col grid on desktop */}
        <section className="border-b border-border-warm bg-[#f9f1e4] py-14 sm:py-20" aria-labelledby="testimonials-heading">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                    Guest Voices · {settings.rating}★ ({settings.reviewCount})
                  </p>
                  <h2
                    id="testimonials-heading"
                    className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl"
                  >
                    Loved by Families &amp; Highway Travelers
                  </h2>
                </div>
                <p className="text-xs text-ink-muted">
                  Sample highlights — owner can replace with verified guest quotes anytime.
                </p>
              </div>

              <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:pb-0">
                {testimonials.map((t) => (
                  <article
                    key={t.guest}
                    className="flex w-[84%] shrink-0 snap-start flex-col justify-between gap-4 rounded-3xl border border-border-warm bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brass hover:shadow-md md:w-auto"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div role="img" className="inline-flex items-center gap-0.5 text-brass" aria-label={`${t.rating} out of 5 stars`}>
                          {Array.from({ length: t.rating }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="h-4 w-4 fill-brass text-brass"
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <Quote className="h-5 w-5 text-brass/45" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-ink">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                      <p className="mt-2 font-marathi text-xs leading-relaxed text-crimson/90">
                        {t.marathi}
                      </p>
                    </div>
                    <div className="border-t border-dashed border-border-warm pt-3">
                      <div className="text-sm font-bold text-ink">{t.guest}</div>
                      <div className="text-xs font-medium text-ink-muted">{t.trip}</div>
                    </div>
                  </article>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Auto-Scroll Gallery Carousel directly above FAQ */}
        <GalleryCarousel
          photos={gallery.photos.filter((p) => p.featuredInCarousel)}
          googleMapsUrl={settings.googleMapsUrl}
        />

        <section className="bg-sand py-14">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                Traveler Guide &amp; FAQ
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-ink">
                Quick Answers for Visitors Coming to Nighoj
              </h2>
            </div>
            <div className="space-y-2.5 sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0">
              {faqs.map((f) => (
                <details key={f.q} className="group rounded-2xl border border-border-warm bg-card p-4 sm:p-5">
                  <summary className="cursor-pointer list-none font-display text-base font-bold text-ink flex items-center justify-between gap-2 sm:text-lg">
                    <span>{f.q}</span>
                    <span className="text-crimson text-lg font-bold transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Nighoj Landmarks & Highway Pit-Stop Guide */}
        <section className="py-14 sm:py-20" aria-labelledby="nighoj-guide-heading">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                    Nighoj Pit-Stop Guide
                  </p>
                  <h2
                    id="nighoj-guide-heading"
                    className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl"
                  >
                    Around Nighoj? Make Hotel Jatra Your Meal Stop
                  </h2>
                </div>
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-warm bg-card px-4 text-xs font-bold text-ink transition hover:border-crimson hover:text-crimson sm:text-sm"
                >
                  <MapPin className="h-4 w-4 text-crimson" aria-hidden="true" />
                  Get Map Directions
                </a>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
                {nighojStops.map((stop) => (
                  <div
                    key={stop.title}
                    className="flex flex-col gap-2 rounded-2xl border border-border-warm bg-card p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-brass sm:p-5"
                  >
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brass-soft text-crimson">
                      <stop.icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold leading-snug text-ink sm:text-base">
                        {stop.title}
                      </h3>
                      <p className="font-marathi text-[11px] font-semibold text-crimson">
                        {stop.marathi}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-ink-muted sm:text-xs sm:leading-relaxed">
                        {stop.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Compact Lodging & Rooms Showcase */}
        <section className="border-t border-border-warm bg-sand py-12 sm:py-16">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
                <BedDouble className="h-4 w-4" aria-hidden="true" />
                Lodging &amp; Family Stay · लॉजिंग आणि रूम्स
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-4xl">
                Staying Overnight in Nighoj? Book Clean AC &amp; Family Rooms
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                Comfortable Standard Non-AC, Deluxe AC, Family Rooms, and Group Suites right on Parner Road (MH SH 51) — parking, hot water, WiFi, and room service from our kitchen.
              </p>
            </div>
            <Link
              href="/rooms"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-espresso px-6 text-sm font-bold text-brass-light shadow transition hover:-translate-y-0.5 hover:bg-crimson hover:text-white"
            >
              <BedDouble className="h-4 w-4" aria-hidden="true" />
              Check Rooms &amp; Rates
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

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
      <MobileStickyBar settings={settings} />
    </>
  );
}
