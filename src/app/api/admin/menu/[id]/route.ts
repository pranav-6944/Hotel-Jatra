import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { invalidateMenuCache } from "@/lib/reservations-service";
import { adminMenuPatchSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json({ error: "Invalid dish ID." }, { status: 400 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = adminMenuPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update." }, { status: 400 });
  }

  const fields: string[] = [];
  const vals: unknown[] = [];
  const d = parsed.data;
  if (d.categoryId !== undefined) { fields.push("categoryId = ?"); vals.push(d.categoryId); }
  if (d.name !== undefined) { fields.push("name = ?"); vals.push(d.name); }
  if (d.marathiName !== undefined) { fields.push("marathiName = ?"); vals.push(d.marathiName); }
  if (d.description !== undefined) { fields.push("description = ?"); vals.push(d.description); }
  if (d.priceInr !== undefined) { fields.push("priceInr = ?"); vals.push(d.priceInr); }
  if (d.dietType !== undefined) { fields.push("dietType = ?"); vals.push(d.dietType); }
  if (d.spiceLevel !== undefined) { fields.push("spiceLevel = ?"); vals.push(d.spiceLevel); }
  if (d.isSignature !== undefined) { fields.push("isSignature = ?"); vals.push(d.isSignature ? 1 : 0); }
  if (d.isAvailable !== undefined) { fields.push("isAvailable = ?"); vals.push(d.isAvailable ? 1 : 0); }
  fields.push("updatedAt = ?");
  vals.push(new Date().toISOString());
  vals.push(itemId);

  const db = await getD1();
  await db.prepare(`UPDATE MenuItem SET ${fields.join(", ")} WHERE id = ?`).bind(...vals).run();
  invalidateMenuCache();
  return NextResponse.json({ ok: true, id: itemId });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json({ error: "Invalid dish ID." }, { status: 400 });
  }

  const db = await getD1();
  await db.prepare("DELETE FROM MenuItem WHERE id = ?").bind(itemId).run();
  invalidateMenuCache();
  return NextResponse.json({ ok: true });
}
