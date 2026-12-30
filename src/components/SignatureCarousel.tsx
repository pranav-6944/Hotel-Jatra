"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Flame, Pause, Play } from "lucide-react";
import { formatINR } from "@/lib/whatsapp";

export interface ShowcaseDish {
  id: number;
  name: string;
  marathiName: string;
  description: string;
  priceInr: number;
  dietType: string;
  spiceLevel: number;
}

export function SignatureCarousel({ dishes }: { dishes: ShowcaseDish[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = dishes.length;
  useEffect(() => {
    if (paused || count <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, count]);

  if (count === 0) return null;
  const active = dishes[index] ?? dishes[0];

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-border-warm bg-espresso text-ivory shadow-2xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="grid items-center md:grid-cols-12">
        <div className="relative h-64 md:col-span-5 md:h-full md:min-h-[340px]">
          <img
            src={index % 2 === 0 ? "/images/thali-card.jpg" : "/images/hero-feast.jpg"}
            alt={active.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-espresso" />
        </div>

        <div className="p-7 sm:p-10 md:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-brass-light/40 bg-brass-light/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brass-light">
              Chef&apos;s Signature · {index + 1} / {count}
            </span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Resume carousel" : "Pause carousel"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ivory/25 text-ivory hover:border-brass-light hover:text-brass-light"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5"
            >
              <div className="flex items-center gap-2.5 text-xs font-semibold">
                <span
                  className={`fssai-mark ${active.dietType === "veg" ? "text-[#3cd07d]" : "text-[#ff6b57]"}`}
                  aria-hidden="true"
                />
                <span>{active.dietType === "veg" ? "Pure Veg" : "Non-Veg"}</span>
                {active.spiceLevel > 0 && (
                  <span className="inline-flex items-center gap-1 text-brass-light">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    {active.spiceLevel === 3 ? "Spicy" : active.spiceLevel === 2 ? "Medium" : "Mild"}
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                {active.name}
              </h3>
              <p className="mt-1 font-marathi text-base text-brass-light">{active.marathiName}</p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ivory/80 sm:text-base">
                {active.description}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="text-2xl font-extrabold text-brass-light tabular-nums">
                  {formatINR(active.priceInr)}
                </span>
                <Link
                  href="/menu"
                  className="inline-flex min-h-10 items-center rounded-full bg-crimson px-5 text-sm font-bold text-white transition hover:bg-crimson-hover"
                >
                  Order on Menu Card
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between gap-4 border-t border-ivory/15 pt-5">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Signature dishes">
              {dishes.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Show ${d.name}`}
                  onClick={() => setIndex(i)}
                  className={`h-2 rounded-full transition-all ${
                    i === index ? "w-7 bg-brass-light" : "w-2 bg-ivory/30 hover:bg-ivory/60"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous dish"
                onClick={() => setIndex((prev) => (prev - 1 + count) % count)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 text-ivory transition hover:border-brass-light hover:text-brass-light"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next dish"
                onClick={() => setIndex((prev) => (prev + 1) % count)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 text-ivory transition hover:border-brass-light hover:text-brass-light"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
