import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { invalidateMenuCache } from "@/lib/reservations-service";
import { adminCategoryCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = adminCategoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid category name." },
      { status: 400 }
    );
  }

  const { name, marathiName } = parsed.data;
  const slugBase = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = slugBase || `cat-${Date.now().toString(36)}`;

  const db = await getD1();
  const existing = await db
    .prepare("SELECT id, name FROM MenuCategory WHERE LOWER(name) = LOWER(?) OR slug = ? LIMIT 1")
    .bind(name, slug)
    .first<{ id: number; name: string }>();
  if (existing) {
    return NextResponse.json(
      { error: `Category "${existing.name}" already exists.`, id: Number(existing.id) },
      { status: 409 }
    );
  }

  const maxRow = await db
    .prepare("SELECT COALESCE(MAX(sortOrder), 0) AS maxOrder FROM MenuCategory")
    .first<{ maxOrder: number }>();
  const sortOrder = Number(maxRow?.maxOrder ?? 0) + 1;

  try {
    const out = await db
      .prepare("INSERT INTO MenuCategory (slug, name, marathiName, sortOrder) VALUES (?, ?, ?, ?)")
      .bind(slug, name, marathiName, sortOrder)
      .run();
    invalidateMenuCache();
    return NextResponse.json(
      { id: Number(out.meta?.last_row_id), slug, name, marathiName, sortOrder },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Category already exists." }, { status: 409 });
  }
}
