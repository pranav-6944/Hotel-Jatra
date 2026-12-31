import { getCfEnv } from "@/lib/d1";
import { isSafeGalleryR2Key } from "@/lib/gallery-rules";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> }
) {
  const { key } = await params;
  const r2Key = key.join("/");
  if (!isSafeGalleryR2Key(r2Key)) {
    return new Response("Not found", { status: 404 });
  }

  const env = await getCfEnv();
  if (!env.GALLERY_BUCKET) {
    return new Response("Media storage not configured", { status: 404 });
  }

  const object = await env.GALLERY_BUCKET.get(r2Key);
  if (!object) {
    return new Response("Not found", { status: 404 });
  }

  const headers = new Headers();
  if (object.httpMetadata?.contentType) {
    headers.set("Content-Type", object.httpMetadata.contentType);
  }
  headers.set("etag", object.httpEtag);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Content-Disposition", "inline");
  headers.set(
    "Cache-Control",
    object.httpMetadata?.cacheControl ?? "public, max-age=31536000, immutable"
  );

  return new Response(object.body as ReadableStream, { headers });
}
