"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { GalleryPhoto } from "@/lib/gallery-data";

export function GalleryCarousel({
  photos,
  googleMapsUrl,
}: {
  photos: GalleryPhoto[];
  googleMapsUrl: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  // Duplicate photos for seamless infinite horizontal auto-scroll loop
  const track = [...photos, ...photos];

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;
    let last = performance.now();
    const speedPxPerSec = 42;

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      el.scrollLeft += speedPxPerSec * dt;
      if (el.scrollLeft >= el.scrollWidth / 2) {
        el.scrollLeft -= el.scrollWidth / 2;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [paused]);

  function scrollByCard(dir: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 280, behavior: "smooth" });
  }

  return (
    <section className="py-12 sm:py-16" aria-label="Hotel Jatra photo gallery preview">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
              Food &amp; Ambience Snapshots
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-4xl">
              Gallery Preview
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Scroll photos left"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-warm bg-card text-ink hover:border-crimson hover:text-crimson"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume auto-scroll" : "Pause auto-scroll"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-warm bg-card text-ink hover:border-crimson hover:text-crimson"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Scroll photos right"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-warm bg-card text-ink hover:border-crimson hover:text-crimson"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <Link
              href="/gallery"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-bold text-brass-light hover:bg-espresso-soft"
            >
              Full Gallery &amp; Videos <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Auto-scrolling strip */}
      <div
        ref={scrollerRef}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="flex gap-3 overflow-x-auto px-4 pb-2 sm:gap-4 sm:px-6 lg:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {track.map((photo, idx) => (
          <Link
            key={`${photo.id}-${idx}`}
            href="/gallery"
            aria-hidden={idx >= photos.length}
            tabIndex={idx >= photos.length ? -1 : 0}
            className="group relative h-52 w-64 shrink-0 overflow-hidden rounded-2xl border border-border-warm bg-espresso shadow-md sm:h-64 sm:w-80"
          >
            <img
              src={photo.src}
              alt={photo.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/15 to-transparent" />
            <div className="absolute right-3 bottom-3 left-3 text-ivory">
              <div className="text-sm font-bold leading-snug text-white">{photo.title}</div>
              <div className="font-marathi text-[11px] text-brass-light">{photo.marathi}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:px-6 lg:px-8">
        <span>Representative food &amp; dining photos — replace anytime with owner uploads.</span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-crimson hover:underline"
        >
          See Customer-Uploaded Photos on Google Maps →
        </a>
      </div>
    </section>
  );
}
