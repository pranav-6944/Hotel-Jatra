import { asBool, getD1 } from "./d1";
import { GALLERY_PHOTOS, GALLERY_VIDEOS, type GalleryPhoto, type GalleryVideo } from "./gallery-data";

export interface GalleryRecord {
  id: number;
  kind: "photo" | "video";
  title: string;
  marathi: string;
  category: string;
  caption: string;
  src: string;
  youtubeEmbedUrl: string;
  mp4Url: string;
  r2Key: string;
  featuredInCarousel: boolean;
  sortOrder: number;
}

const GALLERY_TTL_MS = 60_000;
let cachedGallery: { records: GalleryRecord[]; exp: number } | null = null;
let inFlightGallery: Promise<GalleryRecord[]> | null = null;

export function invalidateGalleryCache() {
  cachedGallery = null;
}

export async function getGalleryRecords(): Promise<GalleryRecord[]> {
  const now = Date.now();
  if (cachedGallery && cachedGallery.exp > now) return cachedGallery.records;
  if (inFlightGallery) return inFlightGallery;

  try {
    inFlightGallery = (async () => {
      const db = await getD1();
      const res = await db
        .prepare(
          `SELECT id, kind, title, marathi, category, caption, src, youtubeEmbedUrl, mp4Url, r2Key, featuredInCarousel, sortOrder
           FROM GalleryItem
           ORDER BY sortOrder ASC, id DESC`
        )
        .all<Record<string, unknown>>();
      const records: GalleryRecord[] = (res.results ?? []).map((r) => ({
        id: Number(r.id),
        kind: r.kind === "video" ? "video" : "photo",
        title: String(r.title ?? ""),
        marathi: String(r.marathi ?? ""),
        category: String(r.category ?? "Thalis & Curries"),
        caption: String(r.caption ?? ""),
        src: String(r.src ?? ""),
        youtubeEmbedUrl: String(r.youtubeEmbedUrl ?? ""),
        mp4Url: String(r.mp4Url ?? ""),
        r2Key: String(r.r2Key ?? ""),
        featuredInCarousel: asBool(r.featuredInCarousel),
        sortOrder: Number(r.sortOrder ?? 10),
      }));
      cachedGallery = { records, exp: Date.now() + GALLERY_TTL_MS };
      return records;
    })().finally(() => {
      inFlightGallery = null;
    });
    return await inFlightGallery;
  } catch {
    return [
      ...GALLERY_PHOTOS.map((p, idx) => ({
        id: idx + 1,
        kind: "photo" as const,
        title: p.title,
        marathi: p.marathi,
        category: p.category,
        caption: p.caption,
        src: p.src,
        youtubeEmbedUrl: "",
        mp4Url: "",
        r2Key: "",
        featuredInCarousel: p.featuredInCarousel,
        sortOrder: idx + 1,
      })),
      ...GALLERY_VIDEOS.map((v, idx) => ({
        id: 1000 + idx,
        kind: "video" as const,
        title: v.title,
        marathi: v.marathi,
        category: "Videos",
        caption: v.description,
        src: "",
        youtubeEmbedUrl: v.youtubeEmbedUrl ?? "",
        mp4Url: v.mp4Url ?? "",
        r2Key: "",
        featuredInCarousel: false,
        sortOrder: 100 + idx,
      })),
    ];
  }
}

export async function getGalleryData(): Promise<{
  photos: GalleryPhoto[];
  videos: GalleryVideo[];
}> {
  const records = await getGalleryRecords();
  const photos: GalleryPhoto[] = records
    .filter((r) => r.kind === "photo" && Boolean(r.src))
    .map((r) => ({
      id: `g-${r.id}`,
      src: r.src,
      title: r.title,
      marathi: r.marathi,
      category: r.category,
      caption: r.caption,
      featuredInCarousel: r.featuredInCarousel,
    }));
  const videos: GalleryVideo[] = records
    .filter((r) => r.kind === "video" && (Boolean(r.youtubeEmbedUrl) || Boolean(r.mp4Url)))
    .map((r) => ({
      id: `gv-${r.id}`,
      title: r.title,
      marathi: r.marathi,
      youtubeEmbedUrl: r.youtubeEmbedUrl || undefined,
      mp4Url: r.mp4Url || undefined,
      description: r.caption,
    }));
  return { photos, videos };
}
