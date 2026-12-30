import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken, safeEqualHex } from "@/lib/crypto";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ ref: string }> }
) {
  const { ref } = await params;
  const { searchParams } = new URL(request.url);
  const rawToken = searchParams.get("t");
  if (!rawToken) {
    return NextResponse.json({ error: "Missing booking access token." }, { status: 401 });
  }

  const row = await prisma.reservation.findUnique({
    where: { refCode: ref.toUpperCase() },
  });
  if (!row || !safeEqualHex(hashToken(rawToken), row.manageTokenHash)) {
    return NextResponse.json({ error: "Booking not found or invalid link." }, { status: 404 });
  }
  if (row.status !== "PENDING" && row.status !== "CONFIRMED") {
    return NextResponse.json(
      { error: `Booking cannot be cancelled while status is ${row.status}.` },
      { status: 409 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.reservation.update({
      where: { id: row.id },
      data: { status: "CANCELLED" },
    });
    await tx.bookingEvent.create({
      data: {
        reservationId: row.id,
        actor: "GUEST",
        fromStatus: row.status,
        toStatus: "CANCELLED",
        note: "Guest cancelled via private status link; table released immediately.",
      },
    });
    return res;
  });

  return NextResponse.json({ refCode: updated.refCode, status: updated.status });
}
