import { getPublicSettings } from "@/lib/reservations-service";
import { SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Privacy Policy",
  description: "How Hotel Jatra handles guest booking phone numbers, retention, and data security.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const settings = await getPublicSettings();

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
          Data Protection &amp; Retention
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold text-ink">Privacy Policy</h1>
        <p className="mt-2 text-sm text-ink-muted">Last updated: December 30, 2026</p>

        <div className="mt-8 space-y-6 rounded-3xl border border-border-warm bg-card p-7 text-sm leading-relaxed text-ink sm:p-9">
          <section>
            <h2 className="font-display text-xl font-bold">1. Minimal Data Collection</h2>
            <p className="mt-2 text-ink-muted">
              Because customers do not create accounts or log in, {settings.name} collects only what is necessary to hold your table: your <strong>name</strong>, <strong>10-digit mobile number</strong>, party size, arrival time, and optional dining notes (such as kids/mild spice preference or birthday setup).
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">2. How Your Data Is Used</h2>
            <p className="mt-2 text-ink-muted">
              Your details are used strictly to prevent double-booking, apply the fair 24-hour booking limit, allow restaurant staff to confirm or seat your family, and help you open a pre-filled WhatsApp message if you choose to. We <strong>never sell</strong> customer phone numbers or show third-party ad trackers.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">3. Private Status Links &amp; Security</h2>
            <p className="mt-2 text-ink-muted">
              Each booking creates a cryptographically random private status/cancellation link. Only a one-way <strong>SHA-256 hash</strong> of that token is stored in our database, and public booking views mask your phone number (e.g., <code>XXXXXX3210</code>). All traffic runs over HTTPS on Cloudflare Workers + D1.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">4. Automatic 7-Day Data Cleanup</h2>
            <p className="mt-2 text-ink-muted">
              Completed, cancelled, and expired (no-show) reservation records are automatically purged from our Cloudflare D1 database after <strong>7 days</strong>, keeping storage lean and minimizing personal data retention.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold">5. Data Deletion Requests</h2>
            <p className="mt-2 text-ink-muted">
              You can cancel your active booking anytime using your private link, or ask us to delete your record immediately by calling{" "}
              <a href={`tel:${settings.phoneTel}`} className="font-bold text-crimson underline">
                {settings.phoneDisplay}
              </a>.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
    </>
  );
}
