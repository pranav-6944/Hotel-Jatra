"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, Film, X } from "lucide-react";
import type { GalleryPhoto, GalleryVideo } from "@/lib/gallery-data";

const FILTERS = ["All", "Thalis & Curries", "Breads & Handi", "Dining Hall", "Videos"] as const;
type FilterId = (typeof FILTERS)[number];

export function GalleryGridClient({
  photos,
  videos,
  googleMapsUrl,
}: {
  photos: GalleryPhoto[];
  videos: GalleryVideo[];
  googleMapsUrl: string;
}) {
  const [filter, setFilter] = useState<FilterId>("All");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visiblePhotos =
    filter === "All"
      ? photos
      : filter === "Videos"
        ? []
        : photos.filter((p) => p.category === filter);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") setActiveIndex((i) => (i === null ? null : (i + 1) % visiblePhotos.length));
      if (e.key === "ArrowLeft")
        setActiveIndex((i) => (i === null ? null : (i - 1 + visiblePhotos.length) % visiblePhotos.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, visiblePhotos.length]);

  const activePhoto = activeIndex !== null ? visiblePhotos[activeIndex] : null;

  return (
    <div className="space-y-8">
      {/* Real Google Maps Notice */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brass/40 bg-brass-soft/45 p-4 text-sm">
        <div className="max-w-2xl text-ink">
          <strong>Live Customer Photos on Google Maps:</strong> Google Maps user-uploaded photos cannot be auto-copied without owner originals or a Google Places API key. Tap the button to browse live guest photos, or replace these curated images anytime via <code>src/lib/gallery-data.ts</code>.
        </div>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-espresso px-5 text-xs font-bold text-brass-light hover:bg-espresso-soft"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Open Google Maps Photos
        </a>
      </div>

      {/* Filter Pills — single scrollable row on mobile with gliding indicator */}
      <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap" role="tablist" aria-label="Gallery filter">
        {FILTERS.map((f) => {
          const selected = filter === f;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setFilter(f);
                setActiveIndex(null);
              }}
              className={`relative min-h-9 shrink-0 rounded-full border px-4 text-xs font-bold transition-colors sm:text-sm ${
                selected
                  ? "border-espresso text-brass-light"
                  : "border-border-warm bg-card text-ink-muted hover:border-crimson hover:text-crimson"
              }`}
            >
              {selected && (
                <motion.span
                  layoutId="galleryCatPill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-0 rounded-full bg-espresso"
                />
              )}
              <span className="relative z-10">{f}</span>
            </button>
          );
        })}
      </div>

      {/* Compact 2-column mobile / 3-column desktop Photo Grid */}
      {visiblePhotos.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
          {visiblePhotos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-border-warm bg-espresso text-left shadow-sm transition hover:border-brass hover:shadow-lg"
            >
              <img
                src={photo.src}
                alt={photo.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-transparent to-transparent" />
              <div className="absolute right-2.5 bottom-2.5 left-2.5 sm:right-3.5 sm:bottom-3.5 sm:left-3.5">
                <div className="text-xs font-bold text-white sm:text-base">{photo.title}</div>
                <div className="font-marathi text-[10px] text-brass-light sm:text-xs">{photo.marathi}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Videos Section */}
      {(filter === "All" || filter === "Videos") && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-crimson" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-ink">Videos &amp; Kitchen Reels</h2>
          </div>

          {videos.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {videos.map((v) => (
                <div key={v.id} className="overflow-hidden rounded-2xl border border-border-warm bg-card shadow-sm">
                  {v.youtubeEmbedUrl ? (
                    <iframe
                      title={v.title}
                      src={v.youtubeEmbedUrl}
                      loading="lazy"
                      allowFullScreen
                      className="aspect-video w-full border-0"
                    />
                  ) : v.mp4Url ? (
                    <video src={v.mp4Url} controls preload="metadata" className="aspect-video w-full bg-black" />
                  ) : null}
                  <div className="p-4">
                    <h3 className="font-display text-lg font-bold text-ink">{v.title}</h3>
                    <p className="font-marathi text-xs text-crimson">{v.marathi}</p>
                    <p className="mt-1 text-xs text-ink-muted">{v.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-border-warm bg-card p-6 text-sm text-ink-muted">
              <div>
                <strong className="text-ink">Video reels slot ready!</strong> Add owner YouTube or MP4 clips in{" "}
                <code>src/lib/gallery-data.ts</code> (<code>GALLERY_VIDEOS</code>) and they appear here automatically.
              </div>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-crimson px-4 text-xs font-bold text-crimson hover:bg-crimson hover:text-white"
              >
                Watch Guest Clips on Maps
              </a>
            </div>
          )}
        </section>
      )}

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.title}
            onClick={() => setActiveIndex(null)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              aria-label="Close photo preview"
              className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            >
              <X className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex - 1 + visiblePhotos.length) % visiblePhotos.length);
              }}
              aria-label="Previous photo"
              className="absolute left-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <div onClick={(e) => e.stopPropagation()} className="max-h-[88vh] max-w-4xl text-center">
              <img
                src={activePhoto.src}
                alt={activePhoto.title}
                className="mx-auto max-h-[72vh] rounded-2xl object-contain"
              />
              <h3 className="mt-3 font-display text-xl font-bold text-white">{activePhoto.title}</h3>
              <p className="font-marathi text-sm text-brass-light">{activePhoto.marathi}</p>
              <p className="mt-1 text-xs text-ivory/75">{activePhoto.caption}</p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex + 1) % visiblePhotos.length);
              }}
              aria-label="Next photo"
              className="absolute right-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
