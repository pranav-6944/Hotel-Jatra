import type { Metadata } from "next";
import { asBool, getD1 } from "@/lib/d1";
import { addDaysIsoDate, dateRangesOverlap, todayIstIsoDate } from "@/lib/lodging-rules";
import { getPublicSettings } from "@/lib/reservations-service";
import { RoomsBookingClient, type PublicRoom } from "@/components/RoomsBookingClient";
import { MobileStickyBar, SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://hotel-jatra.pranavlamkhade21.workers.dev";

export const metadata: Metadata = {
  title: "Lodging & Rooms in Nighoj",
  description:
    "Clean AC, Non-AC, and Family rooms for overnight stays at Hotel Jatra, Parner Road (MH SH 51), Nighoj — near Ranjankhalge & Malganga Devi Temple. Reserve without login.",
  alternates: { canonical: "/rooms" },
  openGraph: {
    title: "Hotel Jatra Lodging & Rooms | Nighoj, Parner",
    description:
      "Comfortable AC, Non-AC & Family rooms with parking and room service near Ranjankhalge Potholes, Nighoj.",
    url: `${SITE_URL}/rooms`,
  },
};

export default async function RoomsPage() {
  const settings = await getPublicSettings();
  const checkIn = todayIstIsoDate();
  const checkOut = addDaysIsoDate(checkIn, 1);

  const db = await getD1();
  const [roomsRes, bookingsRes] = await Promise.all([
    db
      .prepare("SELECT * FROM LodgingRoom WHERE isAvailable = 1 ORDER BY sortOrder ASC, pricePerNightInr ASC")
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT roomId, checkInDate, checkOutDate
         FROM RoomBooking
         WHERE status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN')
           AND checkOutDate > ?
         ORDER BY checkInDate ASC`
      )
      .bind(checkIn)
      .all<{ roomId: number; checkInDate: string; checkOutDate: string }>(),
  ]);

  const busy = bookingsRes.results ?? [];
  const rooms: PublicRoom[] = (roomsRes.results ?? [])
    .filter((r) => asBool(r.isAvailable))
    .map((r) => {
      const id = Number(r.id);
      const isBooked = busy.some(
        (b) => Number(b.roomId) === id && dateRangesOverlap(checkIn, checkOut, b.checkInDate, b.checkOutDate)
      );
      const nextRow = busy.find(
        (b) => Number(b.roomId) === id && b.checkInDate >= checkOut
      );
      return {
        id,
        code: String(r.code),
        name: String(r.name),
        marathiName: String(r.marathiName ?? ""),
        roomType: String(r.roomType),
        maxGuests: Number(r.maxGuests),
        pricePerNightInr: Number(r.pricePerNightInr),
        amenities: String(r.amenities ?? "")
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        availableHours: String(r.availableHours ?? "24 hrs (Check-in / Check-out flexible)"),
        maxStayNights: Number(r.maxStayNights ?? 14),
        description: String(r.description ?? ""),
        liveStatus: isBooked ? "BOOKED" : "AVAILABLE",
        nextBookedFrom: !isBooked && nextRow ? nextRow.checkInDate : null,
      };
    });

  const lodgingJsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: `${settings.name} — Lodging & Rooms`,
    alternateName: `${settings.marathiName} लॉजिंग आणि रूम्स`,
    url: `${SITE_URL}/rooms`,
    telephone: settings.phoneTel,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.addressLine1,
      addressLocality: "Nighoj, Parner",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    containsPlace: rooms.map((r) => ({
      "@type": "HotelRoom",
      name: r.name,
      description: r.description,
      occupancy: { "@type": "QuantitativeValue", maxValue: r.maxGuests },
      offers: {
        "@type": "Offer",
        price: String(r.pricePerNightInr),
        priceCurrency: "INR",
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(lodgingJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
            Lodging &amp; Family Stay · लॉजिंग आणि रूम्स
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-ink sm:text-5xl">
            AC, Non-AC &amp; Family Rooms in Nighoj
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            Comfortable overnight stays right on Parner Road (MH SH 51) near Mulika Devi College — ideal for families visiting Ranjankhalge, temple pilgrims, and wedding groups. Check live dates and reserve without creating an account.
          </p>
        </div>
        <RoomsBookingClient
          initialData={{
            checkIn,
            checkOut,
            nights: 1,
            summary: {
              total: rooms.length,
              available: rooms.filter((r) => r.liveStatus === "AVAILABLE").length,
              booked: rooms.filter((r) => r.liveStatus === "BOOKED").length,
            },
            rooms,
          }}
          isSamplePricing={settings.isSamplePricing}
        />
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
      <MobileStickyBar settings={settings} />
    </>
  );
}
