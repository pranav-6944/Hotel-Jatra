import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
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

  const row = await prisma.reservation.findUnique({
    where: { refCode: ref.toUpperCase() },
    include: { table: true },
  });
  if (!row || !safeEqualHex(hashToken(rawToken), row.manageTokenHash)) {
    return NextResponse.json({ error: "Booking not found or invalid link." }, { status: 404 });
  }

  const message = formatReservationMessage({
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
  });

  return NextResponse.json({
    reservation: {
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
    },
    whatsappUrl: buildWhatsAppUrl(settings.whatsappNumber, message),
    gracePeriodMin: settings.gracePeriodMin,
  });
}
