import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { adminReservationPatchSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const parsed = adminReservationPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }

  const existing = await prisma.reservation.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
  }

  const nextStatus = parsed.data.status ?? existing.status;
  const nextTableId = parsed.data.tableId ?? existing.tableId;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.reservation.update({
      where: { id },
      data: {
        status: nextStatus,
        tableId: nextTableId,
      },
      include: { table: true },
    });
    await tx.bookingEvent.create({
      data: {
        reservationId: id,
        actor: session.email,
        fromStatus: existing.status,
        toStatus: nextStatus,
        note: parsed.data.note ?? (nextTableId !== existing.tableId ? `Moved to table ${row.table.code}` : ""),
      },
    });
    return row;
  });

  return NextResponse.json({ reservation: updated });
}
