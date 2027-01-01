import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { getMenuCatalog, invalidateMenuCache } from "@/lib/reservations-service";
import { adminMenuCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const catalog = await getMenuCatalog();
  return NextResponse.json(catalog, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = adminMenuCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid dish details." }, { status: 400 });
  }

  const d = parsed.data;
  const slugBase = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = `${slugBase}-${Date.now().toString(36)}`;
  const nowIso = new Date().toISOString();
  const db = await getD1();

  const out = await db
    .prepare(
      `INSERT INTO MenuItem (slug, categoryId, name, marathiName, description, priceInr, dietType, spiceLevel, isSignature, isAvailable, sortOrder, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 99, ?, ?)`
    )
    .bind(
      slug,
      d.categoryId,
      d.name,
      d.marathiName,
      d.description,
      d.priceInr,
      d.dietType,
      d.spiceLevel,
      d.isSignature ? 1 : 0,
      d.isAvailable ? 1 : 0,
      nowIso,
      nowIso
    )
    .run();
  invalidateMenuCache();

  return NextResponse.json({ id: out.meta?.last_row_id, slug }, { status: 201 });
}
