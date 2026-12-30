import type { Metadata } from "next";
import { getLiveFloorStatus, getPublicSettings } from "@/lib/reservations-service";
import { LiveFloorPlanBooking } from "@/components/LiveFloorPlanBooking";
import { MobileStickyBar, SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Table Booking (No Login)",
  description:
    "Check live empty tables and book a family table at Hotel Jatra, Nighoj within the next 24 hours — instant zero-login reservation confirmed via WhatsApp.",
  alternates: { canonical: "/book" },
};

export default async function BookPage() {
  const [settings, floor] = await Promise.all([
    getPublicSettings(),
    getLiveFloorStatus(),
  ]);

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
            Zero Login · Live Table Availability
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-ink sm:text-5xl">
            Live Family Table Booking
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            Pick your arrival slot within the next {settings.maxAdvanceHours} hours and click any{" "}
            <strong className="text-emerald-700">green empty table</strong> to lock it instantly — no account or password required.
          </p>
        </div>
        <LiveFloorPlanBooking initialData={floor} />
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
      <MobileStickyBar settings={settings} />
    </>
  );
}
