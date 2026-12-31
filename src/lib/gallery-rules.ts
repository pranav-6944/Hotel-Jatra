const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const SAFE_KEY_RE = /^gallery\/[a-zA-Z0-9._-]+$/;

/** Converts YouTube watch / short / embed links into a safe youtube-nocookie embed URL. */
export function extractYouTubeEmbedUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  let videoId = "";

  if (host === "youtu.be") {
    videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
  } else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (parsed.pathname === "/watch") {
      videoId = parsed.searchParams.get("v") ?? "";
    } else {
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
        videoId = parts[1] ?? "";
      }
    }
  } else {
    return null;
  }

  return YOUTUBE_ID_RE.test(videoId) ? `https://www.youtube-nocookie.com/embed/${videoId}` : null;
}

/** Accepts only same-origin asset paths (/images/, /api/gallery/media/) or https:// URLs. */
export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/images/") || trimmed.startsWith("/api/gallery/media/")) {
    return !trimmed.includes("..");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeGalleryR2Key(key: string): boolean {
  return SAFE_KEY_RE.test(key) && !key.includes("..");
}

export const ALLOWED_UPLOAD_MIME = {
  "image/jpeg": { kind: "photo" as const, ext: "jpg", maxBytes: 10 * 1024 * 1024 },
  "image/png": { kind: "photo" as const, ext: "png", maxBytes: 10 * 1024 * 1024 },
  "image/webp": { kind: "photo" as const, ext: "webp", maxBytes: 10 * 1024 * 1024 },
  "video/mp4": { kind: "video" as const, ext: "mp4", maxBytes: 50 * 1024 * 1024 },
  "video/webm": { kind: "video" as const, ext: "webm", maxBytes: 50 * 1024 * 1024 },
} as const;

export type AllowedUploadMime = keyof typeof ALLOWED_UPLOAD_MIME;
