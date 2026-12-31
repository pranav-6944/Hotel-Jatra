"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, MapPin, Menu, MessageCircle, Phone, ShieldCheck, Truck, UtensilsCrossed, CalendarCheck, X } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export interface PublicSiteSettings {
  name: string;
  marathiName: string;
  tagline?: string;
  ownerName: string;
  phoneDisplay: string;
  phoneTel: string;
  whatsappNumber: string;
  addressLine1: string;
  addressLine2: string;
  hoursDisplay: string;
  homeDeliveryNote: string;
  logoUrl: string;
  rating: string;
  reviewCount: string;
  googleMapsUrl: string;
  googleMapsEmbedUrl: string;
  googleReviewUrl: string;
  isSamplePricing: boolean;
  maxAdvanceHours: number;
  slotDurationMin: number;
  gracePeriodMin: number;
}

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/book", label: "Tables" },
  { href: "/rooms", label: "Rooms" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ settings }: { settings: PublicSiteSettings }) {
  const [open, setOpen] = useState(false);
  const [staffAuthed, setStaffAuthed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { authenticated: false }))
      .then((d: { authenticated?: boolean }) => {
        if (active && d.authenticated) setStaffAuthed(true);
      })
      .catch(() => {
        // Ignore transient network errors for optional dashboard badge
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="no-print sticky top-0 z-50 border-b border-brass-light/20 bg-espresso/95 text-ivory backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <img
            src={settings.logoUrl}
            alt={`${settings.name} logo`}
            width={78}
            height={44}
            className="h-11 w-auto rounded-lg border border-brass-light/35 bg-[#3c0b11] object-contain shadow-sm transition-transform duration-300 group-hover:scale-105"
          />
          <div className="leading-tight">
            <div className="font-display text-lg font-bold tracking-tight text-white">
              {settings.name}
            </div>
            <div className="font-marathi text-xs text-brass-light">{settings.marathiName} · निघोज</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-semibold lg:flex" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className="text-ivory/85 transition-colors hover:text-brass-light"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {staffAuthed ? (
            <Link
              href="/admin"
              className="hidden md:inline-flex min-h-10 items-center gap-1.5 rounded-full border border-brass-light/60 bg-brass-light/15 px-4 text-xs font-bold text-brass-light transition hover:bg-brass-light hover:text-espresso"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Dashboard
            </Link>
          ) : (
            <Link
              href="/admin/login"
              className="hidden md:inline-flex min-h-10 items-center gap-1.5 rounded-full border border-ivory/30 px-4 text-xs font-bold text-ivory transition hover:border-brass-light hover:text-brass-light"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Staff Login
            </Link>
          )}
          <Link
            href="/book"
            className="hidden sm:inline-flex min-h-10 items-center rounded-full bg-brass-light px-5 text-sm font-bold text-espresso transition hover:-translate-y-0.5 hover:bg-[#f2ca7d]"
          >
            Book Table
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 text-ivory lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, scale: 0.94, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -6 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            style={{ transformOrigin: "top right" }}
            aria-label="Mobile"
            className="overflow-hidden border-t border-brass-light/20 bg-espresso-soft lg:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-base font-semibold text-ivory hover:bg-ivory/10"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href={staffAuthed ? "/admin" : "/admin/login"}
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-base font-semibold text-brass-light hover:bg-ivory/10"
              >
                {staffAuthed ? (
                  <>
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Owner Dashboard
                  </>
                ) : (
                  "Staff Login / Create Account"
                )}
              </Link>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappNumber,
                  `Namaskar ${settings.name}! I'd like to inquire about table booking / home delivery.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-whatsapp px-4 text-sm font-bold text-white"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp Order / Inquiry
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

export function SiteFooter({ settings }: { settings: PublicSiteSettings }) {
  const deliveryWa = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Namaskar ${settings.name}! I would like to order Home Delivery in Nighoj.`
  );

  return (
    <footer className="no-print border-t border-brass-light/20 bg-[#140c08] pb-20 text-[#d7c3ab] sm:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <img
              src={settings.logoUrl}
              alt={`${settings.name} logo`}
              width={88}
              height={50}
              className="h-12 w-auto rounded-lg border border-brass-light/30 bg-[#3c0b11] object-contain shadow-sm"
            />
            <div>
              <div className="font-display text-xl font-bold text-white">{settings.name}</div>
              <div className="font-marathi text-xs text-brass-light">{settings.marathiName} · निघोज</div>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed">
            Authentic Maharashtrian thalis, family dining, and live zero-login table booking in Nighoj, Parner, Ahilyanagar.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-whatsapp/40 bg-whatsapp/15 px-3 py-1.5 text-xs font-semibold text-[#79e6a8]">
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            Home Delivery via WhatsApp
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-brass-light">Pages</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition hover:text-brass-light">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/admin/login"
                className="inline-flex items-center gap-1.5 text-ivory/80 transition hover:text-brass-light"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Staff Login
              </Link>
            </li>
            <li>
              <Link
                href="/admin/register"
                className="text-ivory/70 transition hover:text-brass-light"
              >
                Create Staff Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-brass-light">
            Owner &amp; Direct Contact
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <span className="text-ivory/60">Managed By: </span>
              <span className="font-semibold text-ivory">{settings.ownerName}</span>
            </li>
            <li>
              <a
                href={`tel:${settings.phoneTel}`}
                className="inline-flex items-center gap-2 font-semibold text-ivory hover:text-brass-light"
              >
                <Phone className="h-4 w-4 text-brass-light" aria-hidden="true" />
                {settings.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={deliveryWa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-semibold text-[#79e6a8] hover:underline"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Order Home Delivery on WhatsApp
              </a>
            </li>
            <li className="text-xs text-ivory/65">{settings.homeDeliveryNote}</li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-brass-light">
            Location &amp; Google Map
          </h3>
          <p className="mt-4 text-sm leading-relaxed">
            {settings.addressLine1}
            <br />
            {settings.addressLine2}
          </p>
          <p className="mt-2 text-xs text-brass-light">{settings.hoursDisplay}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={settings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-brass-light px-4 py-2 text-xs font-bold text-espresso transition hover:bg-[#f2ca7d]"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Open Google Maps
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-ivory/10 px-4 py-5 text-xs text-ivory/65">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} {settings.name}, Nighoj · Parner, Ahilyanagar. आपलं स्वागत आहे.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/terms" className="hover:text-brass-light">Terms &amp; Conditions</Link>
            <Link href="/privacy" className="hover:text-brass-light">Privacy Policy</Link>
            <Link href="/refund" className="hover:text-brass-light">Cancellation &amp; Refund</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppFab({ settings }: { settings: PublicSiteSettings }) {
  const href = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Namaskar ${settings.name}! I have an inquiry regarding table booking / menu / home delivery.`
  );

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Hotel Jatra on WhatsApp for inquiries or home delivery"
      whileHover={{ scale: 1.06, y: -2 }}
      whileTap={{ scale: 0.96 }}
      className="no-print fixed right-5 bottom-5 z-40 hidden sm:inline-flex items-center gap-2.5 rounded-full bg-whatsapp px-4 py-3.5 text-sm font-bold text-white shadow-[0_14px_34px_rgba(18,140,74,0.45)] transition-colors hover:bg-whatsapp-hover"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      <span>WhatsApp Inquiry</span>
    </motion.a>
  );
}

export function MobileStickyBar({ settings }: { settings: PublicSiteSettings }) {
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Namaskar ${settings.name}! I'd like to inquire about table booking / home delivery.`
  );
  return (
    <nav
      aria-label="Quick actions"
      className="no-print fixed right-0 bottom-0 left-0 z-40 grid grid-cols-4 border-t border-brass-light/25 bg-espresso/95 px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] text-ivory backdrop-blur-md sm:hidden"
    >
      <a href={`tel:${settings.phoneTel}`} className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-bold">
        <Phone className="h-4 w-4 text-brass-light" aria-hidden="true" />
        Call
      </a>
      <Link href="/menu" prefetch={true} className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-bold">
        <UtensilsCrossed className="h-4 w-4 text-brass-light" aria-hidden="true" />
        Menu
      </Link>
      <Link href="/book" prefetch={true} className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-brass-light">
        <CalendarCheck className="h-4 w-4" aria-hidden="true" />
        Book
      </Link>
      <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-[#79e6a8]">
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        WhatsApp
      </a>
    </nav>
  );
}
