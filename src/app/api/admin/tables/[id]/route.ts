import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { adminTablePatchSchema } from "@/lib/validators";
import { invalidateFloorCache } from "@/lib/reservations-service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const tableId = Number(id);
  if (!Number.isInteger(tableId) || tableId <= 0) {
    return NextResponse.json({ error: "Invalid table ID." }, { status: 400 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = adminTablePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update." }, { status: 400 });
  }

  const fields: string[] = [];
  const vals: unknown[] = [];
  if (parsed.data.label !== undefined) { fields.push("label = ?"); vals.push(parsed.data.label); }
  if (parsed.data.zone !== undefined) { fields.push("zone = ?"); vals.push(parsed.data.zone); }
  if (parsed.data.capacity !== undefined) { fields.push("capacity = ?"); vals.push(parsed.data.capacity); }
  if (parsed.data.isActive !== undefined) { fields.push("isActive = ?"); vals.push(parsed.data.isActive ? 1 : 0); }
  if (parsed.data.manualStatus !== undefined) { fields.push("manualStatus = ?"); vals.push(parsed.data.manualStatus); }
  fields.push("updatedAt = ?");
  vals.push(new Date().toISOString());
  vals.push(tableId);

  const db = await getD1();
  await db.prepare(`UPDATE DiningTable SET ${fields.join(", ")} WHERE id = ?`).bind(...vals).run();
  invalidateFloorCache();
  return NextResponse.json({ ok: true, id: tableId });
}
