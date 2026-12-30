import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hashToken, safeEqualHex } from "@/lib/crypto";
import { getPublicSettings, releaseExpiredReservations } from "@/lib/reservations-service";
import { buildWhatsAppUrl, formatReservationMessage } from "@/lib/whatsapp";
import { BookingTrackerClient } from "@/components/BookingTrackerClient";
import { SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function BookingStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { ref } = await params;
  const { t: rawToken } = await searchParams;
  const settings = await getPublicSettings();
  await releaseExpiredReservations(settings.gracePeriodMin);

  const row = rawToken
    ? await prisma.reservation.findUnique({
        where: { refCode: ref.toUpperCase() },
        include: { table: true },
      })
    : null;

  const valid =
    row && rawToken && safeEqualHex(hashToken(rawToken), row.manageTokenHash);

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        {valid && row && rawToken ? (
          <BookingTrackerClient
            initialBooking={{
              refCode: row.refCode,
              status: row.status,
              guestName: row.guestName,
              maskedPhone: `XXXXXX${row.guestPhone.slice(-4)}`,
              partySize: row.partySize,
              startAt: row.startAt.toISOString(),
              endAt: row.endAt.toISOString(),
              kidsMildOption: row.kidsMildOption,
              celebrationSetup: row.celebrationSetup,
              notes: row.notes,
              table: {
                code: row.table.code,
                label: row.table.label,
                zone: row.table.zone,
                capacity: row.table.capacity,
              },
            }}
            rawToken={rawToken}
            gracePeriodMin={settings.gracePeriodMin}
            whatsappUrl={buildWhatsAppUrl(
              settings.whatsappNumber,
              formatReservationMessage({
                restaurantName: settings.name,
                refCode: row.refCode,
                tableCode: row.table.code,
                zone: row.table.zone,
                guestName: row.guestName,
                guestPhone: row.guestPhone,
                partySize: row.partySize,
                startAtIso: row.startAt.toISOString(),
                kidsMildOption: row.kidsMildOption,
                celebrationSetup: row.celebrationSetup,
                notes: row.notes,
              })
            )}
          />
        ) : (
          <div className="mx-auto max-w-lg rounded-3xl border border-border-warm bg-card p-8 text-center shadow-lg">
            <h1 className="font-display text-2xl font-bold text-ink">Invalid or Missing Booking Link</h1>
            <p className="mt-2 text-sm text-ink-muted">
              For guest privacy, viewing or cancelling a reservation requires the full private link shown after booking.
            </p>
            <Link
              href="/book"
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-crimson px-6 text-sm font-bold text-white"
            >
              Back to Live Table Booking
            </Link>
          </div>
        )}
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
    </>
  );
}
