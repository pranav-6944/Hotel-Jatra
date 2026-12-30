import { NextResponse } from "next/server";
import { asBool, asIso, getD1 } from "@/lib/d1";
import { hashToken, safeEqualHex } from "@/lib/crypto";
import { getPublicSettings, releaseExpiredReservations } from "@/lib/reservations-service";
import { buildWhatsAppUrl, formatReservationMessage } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ ref: string }> }
) {
  const { ref } = await params;
  const { searchParams } = new URL(request.url);
  const rawToken = searchParams.get("t");
  if (!rawToken) {
    return NextResponse.json({ error: "Missing booking access token." }, { status: 401 });
  }

  const settings = await getPublicSettings();
  await releaseExpiredReservations(settings.gracePeriodMin);

  const db = await getD1();
  const row = await db
    .prepare(
      `SELECT r.*, t.code AS tableCode, t.label AS tableLabel, t.zone AS tableZone, t.capacity AS tableCapacity
       FROM Reservation r
       INNER JOIN DiningTable t ON t.id = r.tableId
       WHERE r.refCode = ? LIMIT 1`
    )
    .bind(ref.toUpperCase())
    .first<Record<string, unknown>>();

  if (!row || !safeEqualHex(hashToken(rawToken), String(row.manageTokenHash))) {
    return NextResponse.json({ error: "Booking not found or invalid link." }, { status: 404 });
  }

  const startIso = asIso(row.startAt);
  const guestPhone = String(row.guestPhone);
  const message = formatReservationMessage({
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
  });

  return NextResponse.json({
    reservation: {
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
    },
    whatsappUrl: buildWhatsAppUrl(settings.whatsappNumber, message),
    gracePeriodMin: settings.gracePeriodMin,
  });
}
