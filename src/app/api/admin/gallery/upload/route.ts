import { NextResponse } from "next/server";
import { getCfEnv } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { ALLOWED_UPLOAD_MIME, type AllowedUploadMime } from "@/lib/gallery-rules";

export const dynamic = "force-dynamic";

function matchesMagicBytes(buf: Uint8Array, mime: AllowedUploadMime): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/webp") {
    return (
      buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
    );
  }
  if (mime === "video/mp4") {
    return buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70;
  }
  if (mime === "video/webm") {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  return false;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const env = await getCfEnv();
  if (!env.GALLERY_BUCKET) {
    return NextResponse.json(
      {
        error:
          "Cloudflare R2 storage is not enabled on this account yet. Enable R2 in Cloudflare Dashboard, then ask us to connect the bucket. You can still add YouTube links and https:// image URLs right now!",
      },
      { status: 503 }
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please choose a photo or video file." }, { status: 400 });
  }

  if (!(file.type in ALLOWED_UPLOAD_MIME)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WebP photos or MP4 / WebM videos are allowed." },
      { status: 400 }
    );
  }

  const mime = file.type as AllowedUploadMime;
  const spec = ALLOWED_UPLOAD_MIME[mime];
  if (file.size <= 0 || file.size > spec.maxBytes) {
    const limitMb = Math.round(spec.maxBytes / (1024 * 1024));
    return NextResponse.json({ error: `File exceeds ${limitMb} MB limit.` }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesMagicBytes(bytes, mime)) {
    return NextResponse.json(
      { error: "File contents do not match the declared image/video type." },
      { status: 400 }
    );
  }

  const rand = crypto.randomUUID();
  const r2Key = `gallery/${Date.now()}-${rand}.${spec.ext}`;
  await env.GALLERY_BUCKET.put(r2Key, bytes, {
    httpMetadata: {
      contentType: mime,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });

  return NextResponse.json(
    {
      kind: spec.kind,
      r2Key,
      url: `/api/gallery/media/${r2Key}`,
    },
    { status: 201 }
  );
}
