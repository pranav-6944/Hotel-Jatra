"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Flame,
  MessageCircle,
  Phone,
} from "lucide-react";
import { buildWhatsAppUrl, formatINR } from "@/lib/whatsapp";
import type { PublicSiteSettings } from "./SiteShell";

export interface MenuCategoryRow {
  id: number;
  slug: string;
  name: string;
  marathiName: string;
}

export interface MenuItemRow {
  id: number;
  slug: string;
  categoryId: number;
  category: { slug: string; name: string };
  name: string;
  marathiName: string;
  description: string;
  priceInr: number;
  dietType: string;
  spiceLevel: number;
  isSignature: boolean;
}

type BookPage =
  | { kind: "cover"; id: string; label: string }
  | {
      kind: "category";
      id: string;
      label: string;
      category: MenuCategoryRow;
      items: MenuItemRow[];
      imageSrc: string;
      pageNum: number;
      totalCategoryPages: number;
    }
  | { kind: "colophon"; id: string; label: string }
  | { kind: "back"; id: string; label: string };

const CATEGORY_PHOTOS = [
  "/images/thali-overhead.jpg",
  "/images/curry-spread.jpg",
  "/images/biryani-handi.jpg",
  "/images/naan-platter.jpg",
  "/images/thali-card.jpg",
  "/images/hero-feast.jpg",
  "/images/family-dining.jpg",
];

function pickCategoryPhoto(slug: string, index: number): string {
  const s = slug.toLowerCase();
  if (s.includes("thali")) return "/images/thali-overhead.jpg";
  if (s.includes("biryani") || s.includes("rice") || s.includes("handi")) {
    return "/images/biryani-handi.jpg";
  }
  if (s.includes("bread") || s.includes("roti") || s.includes("bhakri") || s.includes("naan")) {
    return "/images/naan-platter.jpg";
  }
  if (s.includes("curry") || s.includes("veg") || s.includes("gravy") || s.includes("main")) {
    return "/images/curry-spread.jpg";
  }
  if (s.includes("starter") || s.includes("snack")) return "/images/thali-card.jpg";
  return CATEGORY_PHOTOS[index % CATEGORY_PHOTOS.length] ?? "/images/hero-feast.jpg";
}

function SpiceLabel({ level }: { level: number }) {
  if (level <= 0) return null;
  const label = level >= 3 ? "Hot" : level === 2 ? "Med" : "Mild";
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-crimson">
      <Flame className="h-2.5 w-2.5" aria-hidden="true" />
      {label}
    </span>
  );
}

function QtyControl({
  item,
  qty,
  onUpdateQty,
  dark = false,
}: {
  item: MenuItemRow;
  qty: number;
  onUpdateQty: (id: number, delta: number) => void;
  dark?: boolean;
}) {
  if (qty > 0) {
    return (
      <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-espresso px-1 py-0.5 text-brass-light">
        <button
          type="button"
          onClick={() => onUpdateQty(item.id, -1)}
          aria-label={`Remove one ${item.name}`}
          className="h-6 w-6 rounded-full text-xs font-bold text-white hover:bg-white/15"
        >
          −
        </button>
        <span className="min-w-4 text-center text-xs font-bold tabular-nums">{qty}</span>
        <button
          type="button"
          onClick={() => onUpdateQty(item.id, 1)}
          aria-label={`Add one more ${item.name}`}
          className="h-6 w-6 rounded-full text-xs font-bold text-white hover:bg-white/15"
        >
          +
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onUpdateQty(item.id, 1)}
      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
        dark
          ? "border-brass-light/40 bg-white/10 text-brass-light hover:bg-brass-light hover:text-espresso"
          : "border-brass/45 bg-card text-ink hover:border-crimson hover:text-crimson"
      }`}
    >
      Add +
    </button>
  );
}

function BookPageFace({
  page,
  settings,
  categories,
  bag,
  onUpdateQty,
  onJumpCategory,
  onOpenBook,
  side,
}: {
  page: BookPage;
  settings: PublicSiteSettings;
  categories: MenuCategoryRow[];
  bag: Map<number, number>;
  onUpdateQty: (id: number, delta: number) => void;
  onJumpCategory: (categoryIndex: number) => void;
  onOpenBook: () => void;
  side: "left" | "right" | "single";
}) {
  const spineShadow =
    side === "right"
      ? "bg-gradient-to-r from-[#1c120e]/20 via-[#1c120e]/5 to-transparent"
      : side === "left"
        ? "bg-gradient-to-l from-[#1c120e]/20 via-[#1c120e]/5 to-transparent"
        : "bg-gradient-to-r from-[#1c120e]/12 via-transparent to-transparent";

  if (page.kind === "cover") {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-r-2xl rounded-l-md bg-gradient-to-br from-[#2b1a13] via-espresso to-[#160d09] p-5 text-ivory sm:p-7">
        {/* Decorative double gold binding border */}
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-brass/65" />
        <div className="pointer-events-none absolute inset-[17px] rounded-lg border border-brass-light/25" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/45 to-transparent" />

        <div className="relative z-10 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.18em] text-brass-light/90">
          <span>Est. Nighoj</span>
          <span>Menu Card</span>
        </div>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="overflow-hidden rounded-2xl border border-brass/55 bg-[#3c0b11] shadow-lg">
            <img
              src="/images/hotel-jatra-logo.jpg"
              alt={`${settings.name} official logo`}
              className="h-24 w-auto max-w-[230px] object-contain sm:h-28 sm:max-w-[270px]"
            />
          </div>
          <p className="mt-4 font-marathi text-lg font-bold text-brass-light sm:text-xl">
            {settings.marathiName}
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {settings.name}
          </h2>
          <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/75">
            Authentic Maharashtrian Kitchen
          </p>
          <div className="my-4 h-px w-24 bg-gradient-to-r from-transparent via-brass-light to-transparent" />
          <div className="flex max-w-xs flex-wrap justify-center gap-1.5">
            {categories.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onJumpCategory(idx)}
                className="rounded-full border border-brass/40 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-ivory/90 transition hover:border-brass-light hover:bg-brass-light hover:text-espresso sm:text-[11px]"
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-2.5 text-center">
          <button
            type="button"
            onClick={onOpenBook}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brass-light px-6 text-xs font-extrabold uppercase tracking-[0.08em] text-espresso shadow-lg transition hover:bg-white sm:text-sm"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Open Menu Book
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="text-[10px] text-ivory/65">{settings.addressLine2}</p>
        </div>
      </div>
    );
  }

  if (page.kind === "back") {
    const waUrl = buildWhatsAppUrl(
      settings.whatsappNumber,
      `Namaskar ${settings.name}! I just browsed your Menu Book and would like to inquire about dining or home delivery.`
    );
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-l-2xl rounded-r-md bg-gradient-to-bl from-[#2b1a13] via-espresso to-[#160d09] p-5 text-ivory sm:p-7">
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-brass/65" />
        <div className="pointer-events-none absolute inset-[17px] rounded-lg border border-brass-light/25" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/45 to-transparent" />

        <div className="relative z-10 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-brass-light/90">
          Visit Again · पुन्हा भेट द्या
        </div>

        <div className="relative z-10 space-y-3 text-center">
          <p className="font-marathi text-2xl font-bold text-brass-light">
            धन्यवाद!
          </p>
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {settings.name}
          </h2>
          <p className="mx-auto max-w-xs text-xs leading-relaxed text-ivory/80 sm:text-sm">
            {settings.addressLine1}
            <br />
            {settings.addressLine2}
          </p>
          <p className="text-xs font-semibold text-brass-light">{settings.hoursDisplay}</p>
          <p className="text-[11px] text-ivory/70">{settings.homeDeliveryNote}</p>

          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link
              href="/book"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brass-light px-4 text-xs font-bold text-espresso transition hover:bg-white"
            >
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Book Table
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-whatsapp px-4 text-xs font-bold text-white transition hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              WhatsApp
            </a>
            <a
              href={`tel:${settings.phoneTel}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brass-light/50 px-4 text-xs font-bold text-ivory transition hover:border-brass-light"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              Call
            </a>
          </div>
        </div>

        <p className="relative z-10 text-center text-[10px] text-ivory/55">
          {settings.isSamplePricing
            ? "Sample menu prices — confirm final rates at the counter."
            : "Taxes as applicable · Freshly prepared to order."}
        </p>
      </div>
    );
  }

  if (page.kind === "colophon") {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#fdf8f0] p-6 text-center text-ink">
        <div className="pointer-events-none absolute inset-3 rounded-lg border border-brass/35" />
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 w-full">
          <div className={`h-full w-10 ${side === "left" ? "ml-auto" : ""} ${spineShadow}`} />
        </div>
        <img
          src="/images/hotel-jatra-logo.jpg"
          alt=""
          aria-hidden="true"
          className="h-16 w-auto rounded-xl border border-brass/35 object-contain opacity-90 shadow-sm"
        />
        <p className="mt-3 font-marathi text-lg font-bold text-crimson">
          चविष्ट आणि घरगुती
        </p>
        <p className="mt-1 font-display text-xl font-bold text-ink">
          Prepared Fresh Daily
        </p>
        <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-ink-muted">
          Special family thali orders, birthdays, and Nighoj parcel inquiries accepted directly via WhatsApp.
        </p>
      </div>
    );
  }

  const cornerRadius =
    side === "left" ? "rounded-l-xl" : side === "right" ? "rounded-r-xl" : "rounded-xl";

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${cornerRadius} bg-gradient-to-b from-[#fffcf5] via-[#fcf5e8] to-[#f7ecda] p-4 text-ink sm:p-6`}
    >
      {/* Classic printed page frame */}
      <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-brass/40" />
      {/* Paper crease near book spine */}
      <div
        className={`pointer-events-none absolute inset-y-0 w-10 ${
          side === "left" ? "right-0" : "left-0"
        } ${spineShadow}`}
      />

      {/* Printed header */}
      <div className="relative z-10 flex items-start justify-between gap-3 border-b border-brass/40 pb-3">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-crimson">
            Section {page.pageNum} of {page.totalCategoryPages}
          </p>
          <h3 className="mt-0.5 font-display text-xl font-bold leading-tight text-ink sm:text-2xl">
            {page.category.name}
          </h3>
          {page.category.marathiName && (
            <p className="font-marathi text-xs font-bold text-crimson">
              {page.category.marathiName}
            </p>
          )}
        </div>
        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-brass/45 shadow-sm sm:h-14 sm:w-20">
          <img
            src={page.imageSrc}
            alt={page.category.name}
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Dotted-leader printed dish rows */}
      <div className="relative z-10 mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1 sm:space-y-3">
        {page.items.length === 0 ? (
          <p className="py-10 text-center text-xs text-ink-muted">
            Dishes in this section are temporarily sold out.
          </p>
        ) : (
          page.items.map((item) => {
            const qty = bag.get(item.id) ?? 0;
            return (
              <div
                key={item.id}
                className="border-b border-dashed border-border-warm/90 pb-2.5 last:border-b-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`fssai-mark scale-90 ${
                          item.dietType === "veg" ? "text-veg" : "text-crimson"
                        }`}
                        title={item.dietType === "veg" ? "Vegetarian" : "Non-Vegetarian"}
                      />
                      <span className="font-display text-sm font-bold leading-snug text-ink sm:text-[15px]">
                        {item.name}
                      </span>
                      {item.isSignature && (
                        <span className="hidden rounded bg-brass-soft px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#6d4506] sm:inline">
                          Chef
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 pl-[21px]">
                      {item.marathiName && (
                        <span className="font-marathi text-[11px] font-semibold text-crimson/90">
                          {item.marathiName}
                        </span>
                      )}
                      <SpiceLabel level={item.spiceLevel} />
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-sm font-extrabold text-ink tabular-nums">
                      {formatINR(item.priceInr)}
                    </span>
                    <QtyControl item={item} qty={qty} onUpdateQty={onUpdateQty} />
                  </div>
                </div>
                {item.description && (
                  <p className="mt-1 pl-[21px] text-[11px] leading-snug text-ink-muted line-clamp-2">
                    {item.description}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Printed footer folio */}
      <div className="relative z-10 mt-2 flex items-center justify-between border-t border-brass/30 pt-2 text-[10px] font-semibold text-ink-muted">
        <span className="font-display italic">{settings.name}</span>
        <span className="tabular-nums">Page {page.pageNum}</span>
      </div>
    </div>
  );
}

export function MenuFlipbook({
  categories,
  items,
  settings,
  bag,
  onUpdateQty,
}: {
  categories: MenuCategoryRow[];
  items: MenuItemRow[];
  settings: PublicSiteSettings;
  bag: Map<number, number>;
  onUpdateQty: (id: number, delta: number) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const pages = useMemo<BookPage[]>(() => {
    const catPages: BookPage[] = categories.map((cat, idx) => ({
      kind: "category",
      id: `cat-${cat.id}`,
      label: cat.name,
      category: cat,
      items: items.filter((item) => item.category.slug === cat.slug),
      imageSrc: pickCategoryPhoto(cat.slug, idx),
      pageNum: idx + 1,
      totalCategoryPages: categories.length,
    }));

    const list: BookPage[] = [
      { kind: "cover", id: "cover", label: "Cover" },
      ...catPages,
    ];
    // Keep physical desktop sheets evenly paired before the Back Cover
    if (list.length % 2 === 0) {
      list.push({ kind: "colophon", id: "colophon", label: "Note" });
    }
    list.push({ kind: "back", id: "back", label: "Back Cover" });
    return list;
  }, [categories, items]);

  const sheets = useMemo(() => {
    const out: { front: BookPage; back: BookPage; index: number }[] = [];
    for (let i = 0; i < pages.length; i += 2) {
      const front = pages[i];
      const back = pages[i + 1];
      if (front && back) {
        out.push({ front, back, index: out.length });
      }
    }
    return out;
  }, [pages]);

  // Desktop uses physical 2-page sheets (0 = closed front, sheets.length = closed back)
  const [flippedSheets, setFlippedSheets] = useState(0);
  const [activeTurnIdx, setActiveTurnIdx] = useState<number | null>(null);

  // Mobile uses single portrait page index (0 .. pages.length - 1)
  const [mobilePage, setMobilePage] = useState(0);
  const [mobileDir, setMobileDir] = useState<1 | -1>(1);

  useEffect(() => {
    if (activeTurnIdx === null) return;
    const t = window.setTimeout(() => setActiveTurnIdx(null), 740);
    return () => window.clearTimeout(t);
  }, [activeTurnIdx, flippedSheets]);

  function goDesktopSheet(next: number) {
    const clamped = Math.max(0, Math.min(sheets.length, next));
    if (clamped === flippedSheets) return;
    setActiveTurnIdx(clamped > flippedSheets ? flippedSheets : clamped);
    setFlippedSheets(clamped);
  }

  function goMobilePage(next: number) {
    const clamped = Math.max(0, Math.min(pages.length - 1, next));
    if (clamped === mobilePage) return;
    setMobileDir(clamped > mobilePage ? 1 : -1);
    setMobilePage(clamped);
  }

  function handleNext() {
    goDesktopSheet(flippedSheets + 1);
    goMobilePage(mobilePage + 1);
  }

  function handlePrev() {
    goDesktopSheet(flippedSheets - 1);
    goMobilePage(mobilePage - 1);
  }

  function handleJumpCategory(categoryIndex: number) {
    // Page index inside `pages`: cover is 0, categories start at 1
    const targetPageIdx = categoryIndex + 1;
    const targetSheet = Math.ceil(targetPageIdx / 2);
    goDesktopSheet(targetSheet);
    goMobilePage(targetPageIdx);
  }

  function handleOpenBook() {
    goDesktopSheet(1);
    goMobilePage(1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button,a,input,select,textarea")) {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
    if (dx < 0) handleNext();
    else handlePrev();
  }

  // Compute desktop spread centering transform so closed cover sits centered
  const desktopShiftClass =
    flippedSheets === 0
      ? "-translate-x-1/4"
      : flippedSheets === sheets.length
        ? "translate-x-1/4"
        : "translate-x-0";

  const desktopStatus = (() => {
    if (flippedSheets === 0) return "Front Cover";
    if (flippedSheets === sheets.length) return "Back Cover";
    const left = sheets[flippedSheets - 1]?.back.label ?? "";
    const right = sheets[flippedSheets]?.front.label ?? "";
    return right ? `${left} · ${right}` : left;
  })();

  const activeMobilePage = pages[mobilePage] ?? pages[0];
  const canGoPrevDesktop = flippedSheets > 0;
  const canGoNextDesktop = flippedSheets < sheets.length;
  const canGoPrevMobile = mobilePage > 0;
  const canGoNextMobile = mobilePage < pages.length - 1;

  return (
    <section
      role="region"
      aria-label="Hotel Jatra printed flipbook menu card"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="no-print space-y-5 rounded-3xl border border-border-warm bg-gradient-to-b from-sand/85 to-ivory px-3 py-6 shadow-inner outline-none focus-visible:ring-2 focus-visible:ring-crimson sm:px-6 sm:py-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-crimson">
            Printed Menu Book Experience
          </p>
          <p className="text-xs text-ink-muted">
            Swipe or use Next / Previous to turn pages like a real hotel menu card.
          </p>
        </div>
        <span
          aria-live="polite"
          className="rounded-full border border-brass/40 bg-card px-3 py-1 text-[11px] font-bold text-ink"
        >
          <span className="hidden md:inline">{desktopStatus}</span>
          <span className="md:hidden">
            Page {mobilePage + 1} of {pages.length} · {activeMobilePage?.label}
          </span>
        </span>
      </div>

      {/* DESKTOP: True 2-page open hardcover book with stacked rotating 3D sheets */}
      <div className="hidden overflow-x-clip py-2 md:block">
        <div
          className="mx-auto max-w-4xl"
          style={{ perspective: "2200px" }}
        >
          <div
            className={`relative mx-auto h-[560px] w-full transition-transform duration-700 ease-[cubic-bezier(0.645,0.045,0.355,1)] ${desktopShiftClass}`}
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Subtle book edge shadow under the resting spread */}
            <div
              className={`pointer-events-none absolute bottom-[-10px] h-5 rounded-full bg-[#1c120e]/25 blur-md transition-all duration-700 ${
                flippedSheets === 0
                  ? "left-[51%] w-[48%]"
                  : flippedSheets === sheets.length
                    ? "left-[1%] w-[48%]"
                    : "left-[2%] w-[96%]"
              }`}
            />

            {/* Stacked paper edge illusion on left & right outer borders */}
            {flippedSheets > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-[-6px] w-1.5 rounded-l-sm border-y border-l border-[#cdb89a] bg-[repeating-linear-gradient(to_right,#f5ebda_0px,#f5ebda_1px,#d7c3a5_2px)]"
              />
            )}
            {flippedSheets < sheets.length && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 right-[-6px] w-1.5 rounded-r-sm border-y border-r border-[#cdb89a] bg-[repeating-linear-gradient(to_left,#f5ebda_0px,#f5ebda_1px,#d7c3a5_2px)]"
              />
            )}

            {/* Physical turning sheets pivoting along the center spine */}
            {sheets.map((sheet) => {
              const isFlipped = sheet.index < flippedSheets;
              const isTurning = activeTurnIdx === sheet.index;
              const zIndex = isTurning
                ? sheets.length + 10
                : isFlipped
                  ? sheet.index + 1
                  : sheets.length - sheet.index;

              return (
                <div
                  key={sheet.index}
                  className="absolute inset-y-0 left-1/2 w-1/2 origin-left rounded-r-2xl shadow-xl"
                  style={{
                    zIndex,
                    transformStyle: "preserve-3d",
                    transform: isFlipped ? "rotateY(-180deg)" : "rotateY(0deg)",
                    transition: prefersReducedMotion
                      ? "opacity 0.2s ease"
                      : "transform 0.72s cubic-bezier(0.645, 0.045, 0.355, 1)",
                    willChange: isTurning ? "transform" : undefined,
                  }}
                >
                  {/* Front face (visible on right half when unflipped) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-r-2xl"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateY(0deg)",
                    }}
                  >
                    <BookPageFace
                      page={sheet.front}
                      settings={settings}
                      categories={categories}
                      bag={bag}
                      onUpdateQty={onUpdateQty}
                      onJumpCategory={handleJumpCategory}
                      onOpenBook={handleOpenBook}
                      side="right"
                    />
                    {canGoNextDesktop && !isFlipped && (
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Turn to next page"
                        className="absolute right-0 bottom-0 h-14 w-14 rounded-tl-3xl bg-gradient-to-tl from-brass/30 via-transparent to-transparent transition hover:from-brass/50"
                      />
                    )}
                  </div>

                  {/* Back face (visible on left half once rotated -180deg) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-l-2xl"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <BookPageFace
                      page={sheet.back}
                      settings={settings}
                      categories={categories}
                      bag={bag}
                      onUpdateQty={onUpdateQty}
                      onJumpCategory={handleJumpCategory}
                      onOpenBook={handleOpenBook}
                      side="left"
                    />
                    {canGoPrevDesktop && isFlipped && (
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Turn to previous page"
                        className="absolute bottom-0 left-0 h-14 w-14 rounded-tr-3xl bg-gradient-to-tr from-brass/30 via-transparent to-transparent transition hover:from-brass/50"
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Center leather spine stitch shadow when open */}
            {flippedSheets > 0 && flippedSheets < sheets.length && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 z-50 w-4 -translate-x-1/2 bg-gradient-to-r from-[#1c120e]/20 via-[#1c120e]/35 to-[#1c120e]/20"
              />
            )}
          </div>
        </div>
      </div>

      {/* MOBILE: Crisp single-page portrait flipbook pivoting from left spine */}
      <div className="md:hidden">
        <div
          className="relative mx-auto h-[520px] w-full max-w-sm"
          style={{ perspective: "1500px" }}
        >
          {/* Thin paper stack shadow underneath */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-2 right-[-5px] w-1.5 rounded-r-md border-y border-r border-[#cdb89a] bg-[repeating-linear-gradient(to_left,#f5ebda_0px,#f5ebda_1px,#d7c3a5_2px)]"
          />

          <AnimatePresence initial={false} mode="popLayout" custom={mobileDir}>
            {activeMobilePage && (
              <motion.div
                key={activeMobilePage.id}
                custom={mobileDir}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : mobileDir === 1
                      ? { rotateY: 55, opacity: 0.35, scale: 0.98, zIndex: 1 }
                      : { rotateY: -95, opacity: 0.4, zIndex: 10 }
                }
                animate={{ rotateY: 0, opacity: 1, scale: 1, zIndex: 2 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : mobileDir === 1
                      ? { rotateY: -105, opacity: 0, zIndex: 10 }
                      : { rotateY: 65, opacity: 0, zIndex: 1 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0.18 : 0.48,
                  ease: [0.42, 0, 0.25, 1],
                }}
                style={{
                  transformOrigin: "left center",
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                }}
                className="absolute inset-0 overflow-hidden rounded-xl shadow-2xl"
              >
                <BookPageFace
                  page={activeMobilePage}
                  settings={settings}
                  categories={categories}
                  bag={bag}
                  onUpdateQty={onUpdateQty}
                  onJumpCategory={handleJumpCategory}
                  onOpenBook={handleOpenBook}
                  side="single"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Controls: Prev / Next + Category Quick Jump */}
      <div className="flex flex-col items-center gap-3 pt-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={!canGoPrevDesktop && !canGoPrevMobile}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-warm bg-card px-4 text-xs font-bold text-ink shadow-sm transition hover:border-crimson hover:text-crimson disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNextDesktop && !canGoNextMobile}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-espresso px-5 text-xs font-bold text-brass-light shadow-sm transition hover:bg-crimson hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
          >
            Next Page
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible">
          <button
            type="button"
            onClick={() => {
              goDesktopSheet(0);
              goMobilePage(0);
            }}
            className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
              mobilePage === 0
                ? "border-espresso bg-espresso text-brass-light md:border-border-warm md:bg-card md:text-ink-muted"
                : "border-border-warm bg-card text-ink-muted hover:border-brass"
            } ${
              flippedSheets === 0
                ? "md:border-espresso md:bg-espresso md:text-brass-light"
                : ""
            }`}
          >
            Cover
          </button>
          {categories.map((cat, idx) => {
            const pageIdx = idx + 1;
            const isMobileActive = mobilePage === pageIdx;
            const isDesktopActive =
              (flippedSheets > 0 && pageIdx === flippedSheets * 2 - 1) ||
              (flippedSheets < sheets.length && pageIdx === flippedSheets * 2);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleJumpCategory(idx)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  isMobileActive
                    ? "border-crimson bg-crimson text-white md:border-border-warm md:bg-card md:text-ink-muted"
                    : "border-border-warm bg-card text-ink-muted hover:border-brass hover:text-ink"
                } ${
                  isDesktopActive
                    ? "md:border-crimson md:bg-crimson md:text-white"
                    : ""
                }`}
              >
                {cat.name}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              goDesktopSheet(sheets.length);
              goMobilePage(pages.length - 1);
            }}
            className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
              mobilePage === pages.length - 1
                ? "border-espresso bg-espresso text-brass-light md:border-border-warm md:bg-card md:text-ink-muted"
                : "border-border-warm bg-card text-ink-muted hover:border-brass"
            } ${
              flippedSheets === sheets.length
                ? "md:border-espresso md:bg-espresso md:text-brass-light"
                : ""
            }`}
          >
            Back
          </button>
        </div>
      </div>
    </section>
  );
}
