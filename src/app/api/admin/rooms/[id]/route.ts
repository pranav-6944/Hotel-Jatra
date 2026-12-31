import { NextResponse } from "next/server";
import { z } from "zod";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";

const patchRoomSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  marathiName: z.string().trim().max(80).optional(),
  roomType: z.string().trim().min(2, "Room type must be at least 2 characters.").max(40, "Room type is too long.").optional(),
  maxGuests: z.number().int().min(1).max(20).optional(),
  pricePerNightInr: z.number().int().min(200).max(50000).optional(),
  amenities: z.string().trim().max(240).optional(),
  availableHours: z.string().trim().min(2).max(100).optional(),
  maxStayNights: z.number().int().min(1).max(30).optional(),
  description: z.string().trim().max(300).optional(),
  isAvailable: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const roomId = Number(id);
  if (!Number.isInteger(roomId) || roomId <= 0) {
    return NextResponse.json({ error: "Invalid room id." }, { status: 400 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = patchRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid room update." },
      { status: 400 }
    );
  }

  const sets: string[] = [];
  const vals: (string | number)[] = [];
  const d = parsed.data;
  if (d.name !== undefined) { sets.push("name = ?"); vals.push(d.name); }
  if (d.marathiName !== undefined) { sets.push("marathiName = ?"); vals.push(d.marathiName); }
  if (d.roomType !== undefined) { sets.push("roomType = ?"); vals.push(d.roomType); }
  if (d.maxGuests !== undefined) { sets.push("maxGuests = ?"); vals.push(d.maxGuests); }
  if (d.pricePerNightInr !== undefined) { sets.push("pricePerNightInr = ?"); vals.push(d.pricePerNightInr); }
  if (d.amenities !== undefined) { sets.push("amenities = ?"); vals.push(d.amenities); }
  if (d.availableHours !== undefined) { sets.push("availableHours = ?"); vals.push(d.availableHours); }
  if (d.maxStayNights !== undefined) { sets.push("maxStayNights = ?"); vals.push(d.maxStayNights); }
  if (d.description !== undefined) { sets.push("description = ?"); vals.push(d.description); }
  if (d.isAvailable !== undefined) { sets.push("isAvailable = ?"); vals.push(d.isAvailable ? 1 : 0); }

  if (sets.length === 0) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  sets.push("updatedAt = ?");
  vals.push(new Date().toISOString());
  vals.push(roomId);

  const db = await getD1();
  await db
    .prepare(`UPDATE LodgingRoom SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...vals)
    .run();

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const roomId = Number(id);
  if (!Number.isInteger(roomId) || roomId <= 0) {
    return NextResponse.json({ error: "Invalid room id." }, { status: 400 });
  }

  const db = await getD1();
  await db.prepare("DELETE FROM LodgingRoom WHERE id = ?").bind(roomId).run();
  return NextResponse.json({ ok: true });
}
