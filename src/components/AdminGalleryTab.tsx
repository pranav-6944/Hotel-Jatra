"use client";

import { useCallback, useEffect, useState } from "react";
import { Film, Image as ImageIcon, Star, Upload } from "lucide-react";
import { HoldToConfirmButton } from "./MotionPrimitives";

interface GalleryAdminItem {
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

const DEFAULT_GALLERY_CATEGORIES = [
  "Thalis & Curries",
  "Breads & Handi",
  "Dining Hall",
  "Rooms & Stay",
  "Events & Celebrations",
] as const;

const CUSTOM_OPTION = "__CUSTOM__";

/** Auto-compresses uploaded photos in the browser to right-sized WebP before sending to R2. */
async function compressImageToWebp(file: File, maxDim = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );
    if (!blob || blob.size >= file.size) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "gallery-photo";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

export function AdminGalleryTab({ flash }: { flash: (msg: string) => void }) {
  const [items, setItems] = useState<GalleryAdminItem[]>([]);
  const [r2Ready, setR2Ready] = useState(false);
  const [kind, setKind] = useState<"photo" | "video">("photo");
  const [title, setTitle] = useState("");
  const [marathi, setMarathi] = useState("");
  const [category, setCategory] = useState<string>(DEFAULT_GALLERY_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [caption, setCaption] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [r2Key, setR2Key] = useState("");
  const [featured, setFeatured] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadGallery = useCallback(async () => {
    const res = await fetch("/api/admin/gallery", { cache: "no-store" });
    if (!res.ok) return;
    const d = (await res.json()) as { items: GalleryAdminItem[]; r2Ready: boolean };
    setItems(d.items);
    setR2Ready(d.r2Ready);
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setUploading(true);
    try {
      const file = rawFile.type.startsWith("image/") ? await compressImageToWebp(rawFile) : rawFile;
      const savedNote =
        file.size < rawFile.size
          ? ` (auto-compressed ${Math.round(rawFile.size / 1024)} KB → ${Math.round(file.size / 1024)} KB WebP)`
          : "";
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/gallery/upload", {
        method: "POST",
        body: form,
      });
      const d = (await res.json()) as {
        kind?: "photo" | "video";
        url?: string;
        r2Key?: string;
        error?: string;
      };
      if (!res.ok || !d.url) {
        flash(d.error ?? "Upload failed.");
        return;
      }
      if (d.kind) setKind(d.kind);
      setMediaUrl(d.url);
      setR2Key(d.r2Key ?? "");
      if (!title.trim()) {
        setTitle(rawFile.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 60));
      }
      flash(`File uploaded${savedNote}! Now click Save to Gallery.`);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const resolvedCategory =
      kind === "video"
        ? "Videos"
        : category === CUSTOM_OPTION
          ? customCategory.trim()
          : category;
    if (kind === "photo" && resolvedCategory.length < 2) {
      flash("Enter a custom category name (min 2 chars).");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title: title.trim(),
          marathi: marathi.trim(),
          category: resolvedCategory,
          caption: caption.trim(),
          src: kind === "photo" ? mediaUrl.trim() : "",
          videoUrl: kind === "video" ? mediaUrl.trim() : "",
          r2Key,
          featuredInCarousel: kind === "photo" && featured,
        }),
      });
      const d = (await res.json()) as { error?: string };
      if (!res.ok) {
        flash(d.error ?? "Could not add gallery item.");
        return;
      }
      setTitle("");
      setMarathi("");
      setCaption("");
      setMediaUrl("");
      setR2Key("");
      setFeatured(false);
      setCustomCategory("");
      if (kind === "photo") setCategory(resolvedCategory);
      flash(kind === "photo" ? "Photo added to live gallery!" : "Video added to live gallery!");
      await loadGallery();
    } finally {
      setSaving(false);
    }
  }

  async function toggleCarousel(item: GalleryAdminItem) {
    const res = await fetch(`/api/admin/gallery/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featuredInCarousel: !item.featuredInCarousel }),
    });
    if (res.ok) {
      flash(item.featuredInCarousel ? "Removed from homepage strip." : "Added to homepage strip!");
      await loadGallery();
    }
  }

  async function removeItem(id: number) {
    const res = await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash("Removed from gallery.");
      await loadGallery();
    }
  }

  const categoryOptions = Array.from(
    new Set([
      ...DEFAULT_GALLERY_CATEGORIES,
      ...items.filter((i) => i.kind === "photo").map((i) => i.category).filter(Boolean),
      ...(category !== CUSTOM_OPTION && category ? [category] : []),
    ])
  );

  return (
    <div className="space-y-6">
      {/* R2 Storage Status Banner */}
      <div
        className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
          r2Ready
            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
            : "border-amber-300 bg-amber-50 text-amber-950"
        }`}
      >
        {r2Ready ? (
          <span>
            Direct phone/laptop uploads are <strong>active</strong> (JPG, PNG, WebP up to 10 MB; MP4 / WebM up to 50 MB).
          </span>
        ) : (
          <span>
            <strong>R2 Storage Pending Activation:</strong> To upload files directly from your phone, enable{" "}
            <strong>R2 Object Storage</strong> once inside your Cloudflare Dashboard and bind{" "}
            <code>GALLERY_BUCKET</code>. Meanwhile, <strong>YouTube video links</strong> and{" "}
            <strong>https:// photo URLs</strong> work live right now!
          </span>
        )}
      </div>

      {/* Add Photo / Video Form */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="grid gap-3 rounded-3xl border border-border-warm bg-card p-5 sm:grid-cols-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
          <h2 className="font-display text-lg font-bold text-ink">Add Photo or Video</h2>
          <div className="inline-flex rounded-full border border-border-warm bg-sand p-0.5 text-xs font-bold">
            {(["photo", "video"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKind(k);
                  setMediaUrl("");
                  setR2Key("");
                }}
                className={`rounded-full px-3.5 py-1.5 transition ${
                  kind === k ? "bg-espresso text-brass-light" : "text-ink-muted hover:text-ink"
                }`}
              >
                {k === "photo" ? "Photo" : "Video / YouTube"}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-crimson/50 bg-ivory px-4 py-3 text-xs font-bold text-crimson hover:bg-brass-soft/40 sm:col-span-2">
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>
            {uploading
              ? "Uploading..."
              : r2Ready
                ? `Upload ${kind === "photo" ? "Photo (JPG/PNG/WebP)" : "Video (MP4/WebM)"} from Device`
                : "Upload File from Device (Requires R2 Activation)"}
          </span>
          <input
            type="file"
            accept={kind === "photo" ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm"}
            disabled={uploading}
            onChange={(e) => void handleFileUpload(e)}
            className="sr-only"
          />
        </label>

        <input
          required
          minLength={2}
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === "photo" ? "Photo title (e.g. Special Mutton Thali)" : "Video title (e.g. Kitchen Thali Reel)"}
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />
        <input
          maxLength={80}
          value={marathi}
          onChange={(e) => setMarathi(e.target.value)}
          placeholder="मराठी नाव (optional)"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />

        <input
          required
          value={mediaUrl}
          onChange={(e) => setMediaUrl(e.target.value)}
          placeholder={
            kind === "photo"
              ? "Image URL (https://... or uploaded file path)"
              : "YouTube URL (youtu.be / youtube.com / shorts) or MP4 URL"
          }
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm sm:col-span-2"
        />

        {kind === "photo" && (
          <>
            <select
              aria-label="Gallery category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
            >
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={CUSTOM_OPTION}>+ Add Custom Category…</option>
            </select>
            <label className="flex min-h-10 items-center gap-2 rounded-xl border border-border-warm bg-ivory px-3 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-crimson"
              />
              Show in Homepage Auto-Scroll Strip
            </label>
            {category === CUSTOM_OPTION && (
              <input
                required
                minLength={2}
                maxLength={40}
                aria-label="Custom gallery category"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Enter custom category (e.g. Outdoor Parking, Birthday Setup)"
                className="min-h-10 rounded-xl border border-crimson/50 bg-ivory px-3 text-sm sm:col-span-2"
              />
            )}
          </>
        )}

        <input
          maxLength={260}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Short caption / description (optional)"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm sm:col-span-2"
        />

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving || uploading}
            className="min-h-10 rounded-full bg-espresso px-6 text-xs font-bold text-brass-light disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save to Live Gallery"}
          </button>
        </div>
      </form>

      {/* Gallery Inventory */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-border-warm bg-card shadow-sm"
          >
            <div className="relative aspect-[16/10] bg-espresso">
              {item.kind === "photo" && item.src ? (
                <img src={item.src} alt={item.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center gap-2 text-xs font-bold text-brass-light">
                  <Film className="h-5 w-5" aria-hidden="true" />
                  <span>{item.youtubeEmbedUrl ? "YouTube Video" : "MP4 Video"}</span>
                </div>
              )}
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-bold text-white">
                {item.kind === "photo" ? (
                  <>
                    <ImageIcon className="h-3 w-3" aria-hidden="true" />
                    {item.category}
                  </>
                ) : (
                  <>
                    <Film className="h-3 w-3" aria-hidden="true" />
                    Video
                  </>
                )}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-3 p-4">
              <div>
                <div className="text-sm font-bold text-ink">{item.title}</div>
                {item.marathi && (
                  <div className="font-marathi text-xs text-crimson">{item.marathi}</div>
                )}
                {item.caption && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-ink-muted">{item.caption}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {item.kind === "photo" && (
                  <button
                    type="button"
                    onClick={() => void toggleCarousel(item)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                      item.featuredInCarousel
                        ? "bg-amber-100 text-amber-900"
                        : "border border-border-warm text-ink-muted"
                    }`}
                  >
                    <Star className="h-3 w-3" aria-hidden="true" />
                    {item.featuredInCarousel ? "On Homepage" : "Gallery Only"}
                  </button>
                )}
                <HoldToConfirmButton
                  onConfirm={() => void removeItem(item.id)}
                  label="Hold to Delete"
                  holdingLabel="Keep holding..."
                  className="rounded-full border border-red-200 px-3 py-1 text-[11px] font-bold text-red-700 hover:bg-red-50"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
