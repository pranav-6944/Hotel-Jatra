import Link from "next/link";
import { getPublicSettings } from "@/lib/reservations-service";
import { SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cancellation & Refund Policy",
  description: "Free table booking cancellation and home delivery order policy for Hotel Jatra, Nighoj.",
  alternates: { canonical: "/refund" },
};

export default async function RefundPage() {
  const settings = await getPublicSettings();

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
          Cancellation &amp; Refunds
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold text-ink">Cancellation &amp; Refund Policy</h1>
        <p className="mt-2 text-sm text-ink-muted">Last updated: December 30, 2026</p>

        <div className="mt-8 space-y-6 rounded-3xl border border-border-warm bg-card p-7 text-sm leading-relaxed text-ink sm:p-9">
          <section>
            <h2 className="font-display text-xl font-bold">1. Table Reservations Are Free Online (₹0)</h2>
            <p className="mt-2 text-ink-muted">
              {settings.name} does <strong>not charge any advance online fee</strong> for regular family table bookings on{" "}
              <Link href="/book" className="font-bold text-crimson underline">/book</Link>. You pay only for the food and drinks ordered at the restaurant — so no online refund is needed when you cancel a standard table reservation.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">2. Free Self-Cancellation</h2>
            <p className="mt-2 text-ink-muted">
              You may cancel anytime before being seated using the private status link displayed after booking (<code>/booking/HJ-XXXXX?t=...</code>). Cancelling frees the table immediately for other families and resets your 24-hour booking limit.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">3. Home Delivery / Takeaway Pre-Orders</h2>
            <p className="mt-2 text-ink-muted">
              Orders sent over WhatsApp can be cancelled free of charge before kitchen preparation begins. Once freshly cooked or dispatched, please call{" "}
              <a href={`tel:${settings.phoneTel}`} className="font-bold text-crimson underline">
                {settings.phoneDisplay}
              </a>{" "}
              immediately; any agreed refund for a prepaid UPI/direct payment will be processed directly by the restaurant management.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">4. Wrong or Missing Order Items</h2>
            <p className="mt-2 text-ink-muted">
              If an item is missing or incorrect in a takeaway or Nighoj home delivery order, message or call us within 30 minutes of delivery and our team will resolve it with a replacement or bill adjustment.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
    </>
  );
}
