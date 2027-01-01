import { NextResponse } from "next/server";
import { z } from "zod";
import { getCfEnv, getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { extractYouTubeEmbedUrl, isSafeGalleryR2Key, isSafeMediaUrl } from "@/lib/gallery-rules";
import { getGalleryRecords, invalidateGalleryCache } from "@/lib/gallery-service";

export const dynamic = "force-dynamic";

const createGallerySchema = z.object({
  kind: z.enum(["photo", "video"]),
  title: z.string().trim().min(2, "Title must be at least 2 characters.").max(80),
  marathi: z.string().trim().max(80).optional().default(""),
  category: z.string().trim().min(2, "Category must be at least 2 characters.").max(40).default("Thalis & Curries"),
  caption: z.string().trim().max(260).optional().default(""),
  src: z.string().trim().max(400).optional().default(""),
  videoUrl: z.string().trim().max(400).optional().default(""),
  r2Key: z.string().trim().max(180).optional().default(""),
  featuredInCarousel: z.boolean().optional().default(false),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [items, env] = await Promise.all([getGalleryRecords(), getCfEnv()]);
  return NextResponse.json(
    { items, r2Ready: Boolean(env.GALLERY_BUCKET) },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = createGallerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid gallery item." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (d.r2Key && !isSafeGalleryR2Key(d.r2Key)) {
    return NextResponse.json({ error: "Invalid media key." }, { status: 400 });
  }

  let src = "";
  let youtubeEmbedUrl = "";
  let mp4Url = "";

  if (d.kind === "photo") {
    if (!isSafeMediaUrl(d.src)) {
      return NextResponse.json(
        { error: "Provide a valid https:// image URL or upload a photo." },
        { status: 400 }
      );
    }
    src = d.src;
  } else {
    const yt = extractYouTubeEmbedUrl(d.videoUrl);
    if (yt) {
      youtubeEmbedUrl = yt;
    } else if (isSafeMediaUrl(d.videoUrl)) {
      mp4Url = d.videoUrl;
    } else {
      return NextResponse.json(
        { error: "Paste a valid YouTube link or https:// MP4 video URL (or upload a video)." },
        { status: 400 }
      );
    }
  }

  const db = await getD1();
  const maxRow = await db
    .prepare("SELECT COALESCE(MAX(sortOrder), 0) AS maxOrder FROM GalleryItem")
    .first<{ maxOrder: number }>();
  const sortOrder = Number(maxRow?.maxOrder ?? 0) + 1;

  const out = await db
    .prepare(
      `INSERT INTO GalleryItem (kind, title, marathi, category, caption, src, youtubeEmbedUrl, mp4Url, r2Key, featuredInCarousel, sortOrder, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      d.kind,
      d.title,
      d.marathi,
      d.kind === "video" ? "Videos" : d.category,
      d.caption,
      src,
      youtubeEmbedUrl,
      mp4Url,
      d.r2Key,
      d.kind === "photo" && d.featuredInCarousel ? 1 : 0,
      sortOrder,
      new Date().toISOString()
    )
    .run();
  invalidateGalleryCache();

  return NextResponse.json({ id: Number(out.meta?.last_row_id) }, { status: 201 });
}
