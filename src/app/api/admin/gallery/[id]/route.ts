import { NextResponse } from "next/server";
import { z } from "zod";
import { getCfEnv, getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { isSafeGalleryR2Key } from "@/lib/gallery-rules";
import { invalidateGalleryCache } from "@/lib/gallery-service";

const patchGallerySchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  marathi: z.string().trim().max(80).optional(),
  category: z.string().trim().min(2).max(40).optional(),
  caption: z.string().trim().max(260).optional(),
  featuredInCarousel: z.boolean().optional(),
});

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
    return NextResponse.json({ error: "Invalid gallery ID." }, { status: 400 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = patchGallerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update." },
      { status: 400 }
    );
  }

  const fields: string[] = [];
  const vals: (string | number)[] = [];
  const d = parsed.data;
  if (d.title !== undefined) { fields.push("title = ?"); vals.push(d.title); }
  if (d.marathi !== undefined) { fields.push("marathi = ?"); vals.push(d.marathi); }
  if (d.category !== undefined) { fields.push("category = ?"); vals.push(d.category); }
  if (d.caption !== undefined) { fields.push("caption = ?"); vals.push(d.caption); }
  if (d.featuredInCarousel !== undefined) {
    fields.push("featuredInCarousel = ?");
    vals.push(d.featuredInCarousel ? 1 : 0);
  }

  if (fields.length === 0) {
    return NextResponse.json({ error: "No fields to update." }, { status: 400 });
  }

  vals.push(itemId);
  const db = await getD1();
  await db.prepare(`UPDATE GalleryItem SET ${fields.join(", ")} WHERE id = ?`).bind(...vals).run();
  invalidateGalleryCache();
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
    return NextResponse.json({ error: "Invalid gallery ID." }, { status: 400 });
  }

  const db = await getD1();
  const row = await db
    .prepare("SELECT r2Key FROM GalleryItem WHERE id = ? LIMIT 1")
    .bind(itemId)
    .first<{ r2Key: string }>();

  await db.prepare("DELETE FROM GalleryItem WHERE id = ?").bind(itemId).run();
  if (row?.r2Key && isSafeGalleryR2Key(row.r2Key)) {
    const env = await getCfEnv();
    if (env.GALLERY_BUCKET) {
      await env.GALLERY_BUCKET.delete(row.r2Key).catch(() => undefined);
    }
  }
  invalidateGalleryCache();
  return NextResponse.json({ ok: true });
}
