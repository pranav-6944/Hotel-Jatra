# Hotel Jatra App — AI Notes

## Architecture & Key Paths
- **Root:** `C:\Users\prana_b2roblq\Downloads\Main Projects\Hotel-Jatra-App`
- **Previous static backup:** `C:\Users\prana_b2roblq\Downloads\Main Projects\Hotel-Jatra` (~1.09 MB, untouched).
- **Stack:** Next.js 15 App Router, React 19, TypeScript (`strict: true`), Tailwind CSS v4, Framer Motion 12, Lucide icons, Zod, Prisma 6.19 (`sqlite` dev -> `postgresql` prod).

## Key Files
- `prisma/schema.prisma` — `RestaurantSettings`, `MenuCategory`, `MenuItem`, `DiningTable`, `Reservation`, `BookingEvent`, `AdminUser`.
- `prisma/seed.ts` — Seeds 6 categories, 21 Maharashtrian dishes, 13 dining tables across 4 zones, default owner account.
- `src/lib/booking-rules.ts` — Pure tested logic: phone normalization, 24h advance limit, half-open slot overlap, 20-min auto-release expiry, live floor table status derivation.
- `src/lib/reservations-service.ts` — `getPublicSettings`, `releaseExpiredReservations`, `getLiveFloorStatus`.
- `src/lib/crypto.ts` & `src/lib/auth.ts` — `scrypt` password hashing, `SHA-256` guest manage-token hashing, `HMAC-SHA256` signed `httpOnly` admin cookie (fail-closed in prod if `SESSION_SECRET` missing), same-origin CSRF check.
- `src/lib/rate-limit.ts` — Sliding-window limiter (`shortcut:` in-memory for single-node; upgrade to Redis/Upstash for multi-instance prod).
- `src/app/api/**` — Public (`/settings`, `/menu`, `/availability`, `/reservations`, `/reservations/[ref]`, `/reservations/[ref]/cancel`) + Admin (`/admin/auth/login`, `/logout`, `/reservations`, `/reservations/[id]`, `/tables`, `/tables/[id]`, `/menu`, `/menu/[id]`, `/settings`).
- `src/components/LiveFloorPlanBooking.tsx` — Click-to-book live floor map with 20s polling, 24h picker, honeypot, confirmation card & WhatsApp redirect.
- `src/components/MenuCatalogClient.tsx` — Menu filter/search + WhatsApp Order Bag (Home Delivery / Takeaway / Pre-Order).
- `src/components/SignatureCarousel.tsx`, `src/components/GoogleReviewCard.tsx`, `src/components/HeroParallax.tsx`, `src/components/SiteShell.tsx` (footer + floating right-bottom WhatsApp FAB).
- `tests/booking-rules.test.ts` — Unit tests for 24h booking constraints, phone validation, overlap checks, auto-release, and floor statuses.

## Seed Credentials (DEV ONLY — change before prod)
- Email / password configured via `.env` (`ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`).
