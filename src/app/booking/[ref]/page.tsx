import Link from "next/link";
import { asBool, asIso, getD1 } from "@/lib/d1";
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

  const db = await getD1();
  const row = rawToken
    ? await db
        .prepare(
          `SELECT r.*, t.code AS tableCode, t.label AS tableLabel, t.zone AS tableZone, t.capacity AS tableCapacity
           FROM Reservation r
           INNER JOIN DiningTable t ON t.id = r.tableId
           WHERE r.refCode = ? LIMIT 1`
        )
        .bind(ref.toUpperCase())
        .first<Record<string, unknown>>()
    : null;

  const valid =
    row && rawToken && safeEqualHex(hashToken(rawToken), String(row.manageTokenHash));

  const startIso = row ? asIso(row.startAt) : "";
  const guestPhone = row ? String(row.guestPhone) : "";

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        {valid && row && rawToken ? (
          <BookingTrackerClient
            initialBooking={{
              refCode: String(row.refCode),
              status: String(row.status),
              guestName: String(row.guestName),
              maskedPhone: `XXXXXX${guestPhone.slice(-4)}`,
              partySize: Number(row.partySize),
              startAt: startIso,
              endAt: asIso(row.endAt),
              kidsMildOption: asBool(row.kidsMildOption),
              celebrationSetup: asBool(row.celebrationSetup),
              notes: String(row.notes ?? ""),
              table: {
                code: String(row.tableCode),
                label: String(row.tableLabel),
                zone: String(row.tableZone),
                capacity: Number(row.tableCapacity),
              },
            }}
            rawToken={rawToken}
            gracePeriodMin={settings.gracePeriodMin}
            whatsappUrl={buildWhatsAppUrl(
              settings.whatsappNumber,
              formatReservationMessage({
                restaurantName: settings.name,
                refCode: String(row.refCode),
                tableCode: String(row.tableCode),
                zone: String(row.tableZone),
                guestName: String(row.guestName),
                guestPhone,
                partySize: Number(row.partySize),
                startAtIso: startIso,
                kidsMildOption: asBool(row.kidsMildOption),
                celebrationSetup: asBool(row.celebrationSetup),
                notes: String(row.notes ?? ""),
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
