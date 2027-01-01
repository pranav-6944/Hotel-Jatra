"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { CalendarCheck, MessageCircle, Star, Truck, UtensilsCrossed } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { MagneticButton } from "./MotionPrimitives";
import type { PublicSiteSettings } from "./SiteShell";

export function HeroParallax({ settings }: { settings: PublicSiteSettings }) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);
  const [openNow, setOpenNow] = useState<boolean | null>(null);

  useEffect(() => {
    const istHour = Number(
      new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        hour12: false,
      }).format(new Date())
    );
    setOpenNow(istHour >= 11 && istHour <= 23);
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-[86vh] items-center overflow-hidden bg-espresso text-ivory"
    >
      <motion.div style={{ y: bgY }} className="absolute inset-0 -top-12 -bottom-12" aria-hidden="true">
        <img
          src="/images/hero-feast.webp"
          alt="Rich Maharashtrian curry feast served in hammered copper handis"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-[68%_center]"
        />
      </motion.div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#160d09]/95 via-[#160d09]/82 to-[#160d09]/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-espresso via-transparent to-espresso/55"
      />

      <motion.div
        style={{ opacity: contentOpacity }}
        className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-brass-light/40 bg-brass-light/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-brass-light">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {settings.rating} Rated ({settings.reviewCount}) · Nighoj, Parner
            </span>
            {openNow !== null && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                  openNow
                    ? "border border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                    : "border border-amber-400/40 bg-amber-500/15 text-amber-200"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${openNow ? "bg-emerald-400" : "bg-amber-300"}`} />
                {openNow ? "Open Now · Till 12 AM" : "Opens Daily 11 AM"}
              </span>
            )}
          </div>

          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
            Feast Like Family, Spiced the Village Way.
          </h1>
          <p className="mt-3 font-marathi text-lg font-semibold text-brass-light sm:text-2xl">
            {settings.marathiName} · अस्सल महाराष्ट्रीयन जेवण आणि लाइव्ह टेबल बुकिंग
          </p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ivory/85 sm:text-lg">
            See which tables are empty right now and reserve in one click — <strong>no login required</strong>. Authentic Mutton &amp; Chicken Thalis, pure-veg favorites, and WhatsApp home delivery near Mulika Devi College.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <MagneticButton>
              <Link
                href="/book"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brass-light px-6 text-sm font-bold text-espresso shadow-lg transition hover:-translate-y-0.5 hover:bg-[#f2ca7d]"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                Book Live Table (No Login)
              </Link>
            </MagneticButton>
            <Link
              href="/menu"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-crimson px-6 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-crimson-hover"
            >
              <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
              Explore Menu Card
            </Link>
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                `Namaskar ${settings.name}! I would like to order Home Delivery.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-whatsapp px-6 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp Delivery
            </a>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-6 border-t border-brass-light/25 pt-5 text-sm text-ivory/80">
            <span className="inline-flex items-center gap-2">
              <Truck className="h-4 w-4 text-brass-light" aria-hidden="true" />
              Home Delivery via WhatsApp
            </span>
            <span>{settings.hoursDisplay}</span>
            <a href={`tel:${settings.phoneTel}`} className="font-bold text-brass-light hover:underline">
              {settings.phoneDisplay}
            </a>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
