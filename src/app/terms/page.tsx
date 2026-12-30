import { getPublicSettings } from "@/lib/reservations-service";
import { SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Terms & Conditions",
  description: "Booking rules, dining policies, and terms of use for Hotel Jatra, Nighoj.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const settings = await getPublicSettings();

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
          Legal &amp; Dining Policy
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold text-ink">Terms &amp; Conditions</h1>
        <p className="mt-2 text-sm text-ink-muted">Last updated: December 30, 2026</p>

        <div className="mt-8 space-y-6 rounded-3xl border border-border-warm bg-card p-7 text-sm leading-relaxed text-ink sm:p-9">
          <section>
            <h2 className="font-display text-xl font-bold">1. Live Table Booking (No Login Required)</h2>
            <p className="mt-2 text-ink-muted">
              Guests can reserve available green tables directly without creating an account. To keep seating fair for travelers and local families in Nighoj, reservations are limited to the next{" "}
              <strong>{settings.maxAdvanceHours} hours</strong>, with a maximum of <strong>1 active booking per mobile number</strong> in a rolling 24-hour window.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">2. Dining Slot &amp; Auto-Release</h2>
            <p className="mt-2 text-ink-muted">
              Each booking reserves a <strong>{settings.slotDurationMin}-minute</strong> dining slot. If a party does not arrive within <strong>{settings.gracePeriodMin} minutes</strong> of the chosen arrival time (and has not been marked Seated by staff), the system automatically marks the slot as No-Show and frees the table for waiting families.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">3. Menu Pricing &amp; Availability</h2>
            <p className="mt-2 text-ink-muted">
              Online menu prices are kept updated through our management console. Seasonal dishes or busy weekend specials may vary slightly; final billing occurs at {settings.name} or upon confirmation on WhatsApp for takeaway/home delivery.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">4. Home Delivery via WhatsApp</h2>
            <p className="mt-2 text-ink-muted">
              {settings.homeDeliveryNote}. Delivery confirmation, estimated time, and any applicable charges are finalized directly between the customer and restaurant staff on WhatsApp before dispatch.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">5. Fair Use &amp; Anti-Spam</h2>
            <p className="mt-2 text-ink-muted">
              Fake bookings, repeated no-shows, or automated abuse may be rate-limited or blocked so genuine travelers and families always see accurate live table status.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">6. Contact</h2>
            <p className="mt-2 text-ink-muted">
              Questions regarding these terms can be raised with <strong>{settings.ownerName}</strong> at{" "}
              <a href={`tel:${settings.phoneTel}`} className="font-bold text-crimson underline">
                {settings.phoneDisplay}
              </a>
              , {settings.addressLine1}, {settings.addressLine2}.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
    </>
  );
}
