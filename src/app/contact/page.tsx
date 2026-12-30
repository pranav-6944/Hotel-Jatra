import type { Metadata } from "next";
import { Clock, MapPin, MessageCircle, Phone, Truck, User } from "lucide-react";
import { getPublicSettings } from "@/lib/reservations-service";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { MobileStickyBar, SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Directions",
  description:
    "Phone, WhatsApp home delivery desk, opening hours, and Google Maps directions for Hotel Jatra near Molika Devi College, Parner Road (SH 51), Nighoj.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const waDelivery = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Namaskar ${settings.name}! I'd like to inquire about Home Delivery in Nighoj.`
  );

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
            Visit, Call &amp; Home Delivery
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-ink sm:text-5xl">
            Contact Hotel Jatra, Nighoj
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            Direct phone, owner contact, Google Maps directions, and one-tap WhatsApp for table inquiries or local home delivery.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-border-warm bg-card p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-crimson">
                <User className="h-4 w-4" aria-hidden="true" /> Owner / Management
              </div>
              <p className="mt-2 text-lg font-bold text-ink">{settings.ownerName}</p>
            </div>

            <div className="rounded-2xl border border-border-warm bg-card p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-crimson">
                <Phone className="h-4 w-4" aria-hidden="true" /> Direct Phone &amp; WhatsApp
              </div>
              <a
                href={`tel:${settings.phoneTel}`}
                className="mt-2 block text-xl font-extrabold text-ink underline decoration-brass underline-offset-4"
              >
                {settings.phoneDisplay}
              </a>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={waDelivery}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-whatsapp px-5 text-xs font-bold text-white"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Delivery
                </a>
                <a
                  href={`tel:${settings.phoneTel}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-border-warm px-5 text-xs font-bold text-ink"
                >
                  Call Now
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-border-warm bg-card p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-crimson">
                <Truck className="h-4 w-4" aria-hidden="true" /> Home Delivery Info
              </div>
              <p className="mt-2 text-sm text-ink-muted">{settings.homeDeliveryNote}</p>
            </div>

            <div className="rounded-2xl border border-border-warm bg-card p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-crimson">
                <MapPin className="h-4 w-4" aria-hidden="true" /> Address &amp; Hours
              </div>
              <p className="mt-2 text-sm font-semibold text-ink">{settings.addressLine1}</p>
              <p className="text-sm text-ink-muted">{settings.addressLine2}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-crimson">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {settings.hoursDisplay}
              </p>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-3xl border border-border-warm bg-card shadow-lg lg:col-span-7">
            <iframe
              title="Hotel Jatra Nighoj Google Map"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={settings.googleMapsEmbedUrl}
              className="min-h-[380px] w-full flex-1 border-0"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 bg-espresso px-5 py-4 text-sm text-ivory">
              <span>Near Molika Devi College, Parner Road (SH 51), Nighoj</span>
              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-brass-light px-4 py-2 text-xs font-bold text-espresso"
              >
                Get Directions
              </a>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
      <MobileStickyBar settings={settings} />
    </>
  );
}
