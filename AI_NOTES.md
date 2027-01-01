# Hotel Jatra App — AI Notes

## Architecture & Live Deployment
- **Root:** `C:\Users\prana_b2roblq\Downloads\Main Projects\Hotel-Jatra-App`
- **GitHub Repo:** `https://github.com/pranav-6944/Hotel-Jatra` (`main`)
- **Live Cloudflare Worker URL:** `https://hotel-jatra.pranavlamkhade21.workers.dev` (Pass 26 Version `6f909341-a01d-4065-a56f-a74445dcf058`, 1426.11 KiB gzipped, 149ms startup)
- **Cloudflare D1 Database:** `hotel-jatra-db` (`b9071bdd-b049-4368-b7af-c9ab507d20e4`, binding `DB`) — seeded with 6 categories, 21 dishes, 13 dining tables, 1 settings row, and 1 owner account.
- **Previous static backup:** `C:\Users\prana_b2roblq\Downloads\Main Projects\Hotel-Jatra` (~1.09 MB, untouched).
- **Stack:** Next.js 15 App Router, React 19, TypeScript (`strict: true`), Tailwind CSS v4, Framer Motion 12, Lucide icons, Zod, `@opennextjs/cloudflare` 1.21.2, native Cloudflare D1 SQL (`src/lib/d1.ts`, zero Prisma WASM in Worker bundle). `prisma/schema.prisma` + `migrations/0001_init.sql` kept as schema source of truth.

## Verified Live Checks (2026-12-30)
- `GET /`, `/menu`, `/book`, `/about`, `/contact`, `/admin/login` -> all HTTP 200
- `GET /api/menu` -> 6 categories, 21 dishes (live D1)
- `GET /api/availability` -> 13 tables total, 13 empty, `maxAdvanceHours=24` (live D1)
- `GET /api/settings` -> `Hotel Jatra`, `+91 88055 67456` (live D1)
- `GET /api/admin/reservations` (unauthenticated) -> HTTP 401
- `POST /api/reservations` (+26h advance) -> HTTP 400 (24h guard enforced live)
- `wrangler secret put SESSION_SECRET` -> uploaded securely

## Legal, SEO/AEO/GEO & Staff Console Upgrades (Pass 2)
- Added `src/app/sitemap.ts`, `src/app/robots.ts`, full `OpenGraph`/`Twitter`/`geo.*` metadata in `layout.tsx`, and `Restaurant` + `FAQPage` JSON-LD + visible traveler FAQ on `/`.
- Added detailed legal pages linked in footer: `/terms`, `/privacy`, `/refund`.
- Added visible `Staff Login` button in header + footer + `/admin/register` (**invite-code guarded** via Cloudflare secret `OWNER_INVITE_CODE`; fails closed until owner sets secret).
- Added `GET /api/admin/export` (auth-gated, formula-injection-safe UTF-8 BOM Excel CSV) + live booking KPI cards in `/admin`.
- Added `cleanupOldReservations(7)` inside `reservations-service.ts` to auto-delete finished (`COMPLETED`, `CANCELLED`, `NO_SHOW`) bookings older than 7 days.
- D1 Free Tier exact limits verified from `developers.cloudflare.com`: 5M rows read/day, 100k rows written/day, 500 MB per DB (5 GB total across 10 DBs).

## Gallery Carousel & `/gallery` Page (Pass 3)
- Added `src/lib/gallery-data.ts` (7 locally bundled curated photos + editable `GALLERY_VIDEOS` slot for YouTube/MP4 clips; added `biryani-handi.jpg`, `thali-overhead.jpg`, `curry-spread.jpg`, `naan-platter.jpg` from Pexels, all visually verified).
- Added `src/components/GalleryCarousel.tsx` — smooth infinite auto-scroll carousel placed directly above the FAQ section on `/` (5 featured images, pause/play/prev/next controls, reduced-motion safe, links to `/gallery` and Google Maps photos).
- Added `src/components/GalleryGridClient.tsx` + `src/app/gallery/page.tsx` — compact 2-column mobile / 3-column desktop grid, category filters (`All | Thalis & Curries | Breads & Handi | Dining Hall | Videos`), keyboard-navigable lightbox modal, and direct Google Maps Photos button.
- Added `/gallery` to `SiteShell.tsx` nav and `src/app/sitemap.ts`.

## Review Removal & Signature Carousel Update (Pass 4)
- Removed `src/components/GoogleReviewCard.tsx`, the Guest Reviews / Google Maps Review section from `/` and `/contact`, and the "Leave Google Review" footer link (regular Google Maps location embed & Directions link kept).
- Removed the Play/Pause button from `SignatureCarousel.tsx`; auto-sliding runs continuously and pauses only on user interaction (hover/touch/pointer/focus), resuming when released.

## Performance Optimization (Pass 5)
- Baseline measured (`CF-RAY ...-EWR`): `/` 2700ms/1743ms, `/menu` 995ms/875ms, `/book` 1333ms/1580ms, `/terms` 2167ms/2068ms, `/gallery` 582ms/572ms, `/about` 607ms/594ms, `/contact` 964ms/1060ms.
- Root causes: remote D1 round-trips on every click + unthrottled expiry/cleanup `DELETE` queries on every `/` and `/book` hit + missing `loading.tsx` + no Smart Placement.
- Fixes: 60s per-isolate cache for `getPublicSettings()` & `getMenuCatalog()` (invalidated immediately on admin mutations), throttled `releaseExpiredReservations()` (30s) & `cleanupOldReservations()` (6h) with `force=true` on booking `POST`, `src/app/loading.tsx` instant indicator, explicit `prefetch={true}` on nav links, and `"placement": { "mode": "smart" }` in `wrangler.jsonc`.

## 10 Micro-Interactions (Pass 6)
- Added `src/components/MotionPrimitives.tsx` (zero extra deps, uses existing `framer-motion@12` + `MotionConfig reducedMotion="user"`):
  1. `MagneticButton` (Hero primary CTA)
  2. `SearchExpand` (`/menu` expanding search pill)
  3. `ToggleSquash` (`/menu` Veg Only elastic switch)
  4. `LiquidHeartButton` (`/menu` favorites persisted in `localStorage`)
  5. `HoldToConfirmButton` (`/booking/[ref]` Cancel Booking & `/admin` Delete Dish)
  6. `ButtonToProgress` (`/book` submit morphing shimmer loader)
  7. `VelocityTiltCard` (`/menu` clamped ±3.5° 3D card tilt on mouse hover)
  8. `SkeletonGrid` (`loading.tsx` & `/book` skeleton handoff)
  9. `layoutId` Tab Pill Glide (`/menu` `menuCatPill` & `/gallery` `galleryCatPill`)
  10. Origin-Aware Mobile Menu (`transformOrigin: "top right"` spring popover in `SiteShell.tsx`)

## Home Delivery Checkout UX (Pass 7)
- Clarified `/menu` copy: dine-in guests simply browse; Home Delivery / Parcel guests tap `Add +` and check out via WhatsApp.
- Added always-visible sticky floating **Checkout bar** (`bottom-[70px] sm:bottom-6`) once `bagCount > 0`.
- Upgraded checkout drawer with validated Name, 10-digit Mobile, Delivery Address/Landmark, Payment Preference (`Cash on Delivery` / `UPI on Delivery`), Cooking Notes, `HJ-ORD-XXXX` order ref, pre-filled WhatsApp handoff to owner, and confirmation card.

## 3D Flipbook Menu Card (Pass 8)
- Added `src/components/MenuFlipbook.tsx` (zero extra deps — pure CSS 3D `preserve-3d` / `backface-hidden` + `framer-motion` `useReducedMotion`):
  - Desktop (`md+`): true 2-page open hardcover book with stacked physical turning sheets pivoting on the center spine, edge paper thickness illusion, spine gutter shadow, clickable corner curl hotspots, and auto-centered closed front/back covers.
  - Mobile (`<md`): single portrait flipping sheet pivoting along the left spine with `AnimatePresence` page-sweep ordering so outgoing page flips over incoming page.
  - Built dynamically from live D1 `categories` + `items` (with colophon spacer when needed to keep physical sheets evenly paired), Cover logo + TOC category chips, Marathi titles, `fssai-mark` dots, spice labels, tabular `₹` prices, shared `Add +` / `− qty +` stepper wired straight to the sticky Checkout bar, and Back Cover contact/WhatsApp/Book Table actions.
  - Accessible controls: `Previous` / `Next Page` buttons, category quick-jump pills (active indicator synced for both desktop spread & mobile page), horizontal touch/pointer swipe, `ArrowLeft`/`ArrowRight` keyboard nav, `aria-live="polite"` status, and reduced-motion fade fallback.
- Updated `src/components/MenuCatalogClient.tsx` with `layoutId="menuViewPill"` toggle (`Menu Book` default vs `Card Grid & Search`), smart `Print Menu` switch to `grid` before printing, `src/app/menu/page.tsx` `?view=grid|book` query param support, and homepage link to `/menu?view=book`.

## Landing Page Testimonials & Nighoj Pit-Stop Guide (Pass 9)
- Added 2 new compact sections directly to `src/app/page.tsx` (zero extra client JS/deps):
  1. **Guest Testimonials** (`Loved by Families & Highway Travelers`): swipeable horizontal snap cards on mobile / 3-column grid on desktop with bilingual English + Marathi sample highlights clearly labeled as replaceable placeholder quotes (no Google Maps review submission widget re-added).
  2. **Nighoj Pit-Stop Guide** (`Around Nighoj? Make Hotel Jatra Your Meal Stop`): 2-col mobile / 4-col desktop grid highlighting Ranjankhalge (Potholes), Malganga Devi Temple, Birthdays & Group Tables, and late-night SH 51 dining, with a Google Maps Directions link (zero fabricated distance/time claims).

## SEO, AEO & GEO Audit Fixes (Pass 10)
- Fixed inherited canonical bug: removed global `alternates.canonical: "/"` from `layout.tsx` and set explicit per-page canonical URLs + titles/descriptions on `/`, `/menu`, `/book`, `/about`, `/contact`, `/gallery`, `/terms`, `/privacy`, and `/refund`.
- Added `src/app/admin/layout.tsx` with `robots: { index: false, follow: false }` for defense-in-depth on staff console routes.
- Added `robots.googleBot` directives (`max-snippet: -1`, `max-image-preview: "large"`) in `layout.tsx` and explicit AI search/answer crawler rules (`OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`) in `src/app/robots.ts`.
- Upgraded `/` JSON-LD (`WebSite`, `Restaurant` with `image`, `hasMenu`, `hasMap`, `areaServed`, `paymentAccepted`, `currenciesAccepted`, `ReserveAction`, `OrderAction`, `FAQPage`) and added live D1 **`Menu` / `MenuSection` / `MenuItem` JSON-LD** to `/menu` (escaped `<` as `\u003c` for XSS safety).
- Added `public/llms.txt` (AEO/GEO machine-readable facts for AI answer engines) and `src/app/manifest.ts` (fixes `/manifest.webmanifest` 404).
- Still required off-page for #1 Google ranking: custom domain on Cloudflare (`.workers.dev` limits local ranking), Google Search Console verification + `sitemap.xml` submission, Google Business Profile link + NAP consistency + real photos & reviews.

## White-Label Copy Cleanup (Pass 11)
- Removed all customer-facing technical/infrastructure labels so the site reads cleanly for restaurant clients & guests:
  - `src/app/menu/page.tsx`: `Live Cloudflare D1` -> `Authentic Maharashtrian Kitchen`.
  - `src/components/GalleryGridClient.tsx`: removed `Google Places API key`, `src/lib/gallery-data.ts`, and `GALLERY_VIDEOS` developer notes.
  - `src/app/privacy/page.tsx`: removed `SHA-256 hash`, `Cloudflare Workers + D1`, and `Cloudflare D1 database` jargon (kept plain-language security & 7-day cleanup copy).
  - `src/app/refund/page.tsx`: removed raw `/booking/HJ-XXXXX?t=...` code pattern.
  - `src/app/page.tsx`: replaced `/book` and `/menu` paths in FAQ prose with `our Table Booking page` and `our Menu Card`.
  - `src/components/AdminDashboardClient.tsx`: replaced `<code>/book</code>` in empty bookings state.

## Admin Change Login Email (Pass 12)
- Added `POST /api/admin/auth/email` (`src/app/api/admin/auth/email/route.ts`): same-origin CSRF check, auth-gated, rate-limited (6 attempts / 15m per user), Zod email validation, active-user + current-password verification, duplicate-email conflict handling (409, incl. SQLite UNIQUE race), D1 update, and signed `httpOnly` session cookie re-issue with the new email.
- Updated `src/app/admin/page.tsx` and `src/components/AdminDashboardClient.tsx` (`Settings` tab) with a **Change Login Email** form showing the current login email and updating cleanly in place.

## Owner Invite Code Management in Dashboard (Pass 13)
- Added `migrations/0002_staff_invite.sql` (strictly additive `StaffInviteCode` single-row table storing only salted `scrypt` `codeHash`).
- Added `GET / POST / DELETE /api/admin/invite` (`src/app/api/admin/invite/route.ts`): `OWNER`-role gated (`403` for `STAFF`), same-origin CSRF check, rate-limited, 1-click random `JATRA-XXXX-XXXX` generator or custom code (6+ chars), plaintext shown once and hashed via `scrypt`, plus one-click disable.
- Updated `POST /api/admin/auth/register` to verify against D1 `StaffInviteCode` hash first (falling back to `OWNER_INVITE_CODE` secret if unset) and removed the leaked Cloudflare secret instruction from the error message.
- Updated `src/app/admin/page.tsx` & `src/components/AdminDashboardClient.tsx` with the **Staff Invite Code** card (visible only to `OWNER` accounts) with `Copy Code`, `Generate New Code`, `Save Custom Code`, and `Disable Signup`.

## Lodging & Rooms Module (Pass 14)
- Added `migrations/0003_lodging_rooms.sql` (strictly additive `LodgingRoom` & `RoomBooking` tables + 4 sample rooms `R-101`, `R-102`, `R-201`, `R-202` with editable sample tariffs).
- Added `src/lib/lodging-rules.ts` + `tests/lodging-rules.test.ts` (ISO calendar validation, IST today, 90-day advance limit, 14-night cap, half-open `[checkIn, checkOut)` overlap so checkout/next check-in share a day safely) and `formatRoomBookingMessage` in `src/lib/whatsapp.ts`.
- Public APIs: `GET /api/rooms?checkIn=&checkOut=` (live availability) and `POST /api/rooms/bookings` (CSRF, honeypot, rate limit, atomic conditional SQL double-booking & overlapping-phone guard, SHA-256 manage token hash, WhatsApp confirmation URL).
- Admin APIs (auth + CSRF gated): `GET/POST /api/admin/rooms`, `PATCH/DELETE /api/admin/rooms/[id]`, `PATCH /api/admin/rooms/bookings/[id]`.
- UI: `src/app/rooms/page.tsx` (`LodgingBusiness` + `HotelRoom` JSON-LD, `canonical: "/rooms"`), `src/components/RoomsBookingClient.tsx` (date & guest filter, live status badges, zero-login modal + WhatsApp handoff), `src/components/AdminRoomsTab.tsx` (add/edit tariff/pause/delete rooms + manage bookings), `Rooms` nav link in `SiteShell.tsx`, homepage lodging banner in `src/app/page.tsx`, plus `/rooms` in `sitemap.ts` and `public/llms.txt`.

## Nighoj-Only Home Delivery Restriction & Order Limits (Pass 15)
- Added `src/lib/delivery-rules.ts` + `tests/delivery-rules.test.ts`:
  - Strict locality allow-list (6 Nighoj zones + `Outside Nighoj / Another Village` immediate rejection).
  - Official India Post PIN check: **`414306`** only (Nighoj S.O., Tal. Parner, Dist. Ahilyanagar — verified via `maharashtra.gov.in` & `pincode.net.in`).
  - Order limits: **min `₹250`**, **max `25` items** per online Home Delivery order, plus mandatory confirmation checkbox.
  - `Takeaway / Self-Pickup Parcel` remains open to visitors from any village.
- Updated `src/lib/whatsapp.ts` (`formatOrderBagMessage`) to print selected Nighoj locality & PIN in the owner's WhatsApp order summary, and `src/components/MenuCatalogClient.tsx` to block/disable rejected orders before WhatsApp opens.

## Table Modal Time Picker & Persistent Owner Dashboard Link (Pass 16)
- Updated `src/components/LiveFloorPlanBooking.tsx`: added a **Day & Arrival Time** picker (`datetime-local`, 24h bounds, live `Start → End` slot window preview, `Now / +1h / +3h` quick buttons) directly inside the table booking popup modal synced with live floor availability.
- Added `GET /api/admin/auth/me` (`src/app/api/admin/auth/me/route.ts`, `Cache-Control: no-store`, returns `{ authenticated, name?, role? }`).
- Updated `src/components/SiteShell.tsx` (`SiteHeader`): automatically shows a highlighted **`Dashboard`** button (desktop & mobile menu) linking to `/admin` whenever the owner/staff is logged in, so they can browse the entire public website and jump right back to the console.
- Updated `src/components/AdminDashboardClient.tsx`: added a **`View Website`** button (`href="/"`) in the dashboard header.

## Mulika Spelling Fix & Flexible Slot/Upcoming Badges (Pass 17)
- Replaced all 11 source references of `Molika` -> `Mulika` (`migrations/0001_init.sql`, `prisma/schema.prisma`, `public/llms.txt`, `layout.tsx`, `page.tsx`, `about/page.tsx`, `contact/page.tsx`, `rooms/page.tsx`, `HeroParallax.tsx`, `src/lib/d1.ts`, `src/lib/delivery-rules.ts`). Remote D1 `RestaurantSettings.addressLine1` already held `Near Mulika Devi College`.
- Confirmed half-open overlap isolation already lets guests book **today** even when the same table/room is reserved **later tonight / tomorrow**.
- Added selectable dining duration (`30 min`, `1h`, `1.5h`, `2h`, `3h`, `4h`) in `validators.ts`, `POST /api/reservations`, `GET /api/availability`, `whatsapp.ts`, and `/book` modal.
- Added upcoming reservation badges: `Reserved later: HH:MM–HH:MM` on green tables (`/book`) and `Free for selected dates · Next booked from YYYY-MM-DD` on available rooms (`/rooms`).

## Extended 24h Table Slots & Owner Room Hours Controls (Pass 18)
- Expanded table booking durations up to **24 hours** (`30m, 1h, 1.5h, 2h, 3h, 4h, 6h, 8h, 12h, 24h`) in `validators.ts`, `reservations-service.ts`, and `LiveFloorPlanBooking.tsx`, and widened owner-editable settings (`maxAdvanceHours: 2–72`, `slotDurationMin: 30–1440`).
- Added `migrations/0004_room_window.sql` (additive `availableHours` + `maxStayNights` columns on `LodgingRoom`), surfaced on `/rooms`, enforced per-room in `POST /api/rooms/bookings`, and editable inline via **`Edit Hours`** & **`Max Nights`** buttons in `AdminRoomsTab.tsx`.

## Official Logo & Favicon Set (Pass 19)
- Generated crisp optimized assets from the owner's uploaded official logo (`2000×1125`):
  - `public/images/hotel-jatra-logo.jpg` (`1200×675` progressive JPEG, banner logo)
  - `public/images/hotel-jatra-icon.png` (`512×512` padded on exact `#3c0b11` maroon)
  - `src/app/icon.png` (`512×512`), `src/app/apple-icon.png` (`180×180`), `src/app/favicon.ico` (`16/32/48`)
- Updated `SiteShell.tsx` header/footer to wide uncropped maroon-framed badges, `MenuFlipbook.tsx` cover/colophon, `manifest.ts`, `src/lib/d1.ts`, `0001_init.sql`, `prisma/schema.prisma`, and remote D1 `RestaurantSettings.logoUrl`.

## Official Full Menu Replacement (Pass 20)
- Replaced all old sample menu rows in remote D1 (`hotel-jatra-db`) via `migrations/0005_official_menu.sql` (**13 categories, 172 items, 14 signature dishes**, `0.17 MB`, `13.76 ms`), splitting dual Half/Full items into exact individually orderable cart entries and preserving bulk `1 kg` / `Half kg` cooking charges (`300/180` noted in description).
- Turned off `RestaurantSettings.isSamplePricing = 0` since menu prices are now official (room tariff confirmation reminder kept inside `RoomsBookingClient.tsx`).
- Removed leftover non-menu dish mentions (`Solkadhi`, `bajri`, `gulab jamun`) from `src/app/page.tsx`, `src/lib/gallery-data.ts`, and `public/llms.txt`.
- Authoritative menu seed is now `migrations/0005_official_menu.sql` (`prisma/seed.ts` left as original local reference).
- Deployed live as Worker Version `b860dd3b-8cbf-419a-8e30-e7c228e86e87` (`105 ms` startup, `1451.80 KiB` gzipped).

## Custom Dropdown Options in Admin Dashboard (Pass 21)
- Audited all 11 `<select>` dropdowns across the entire app:
  - Added **`+ Add Custom …`** support to all 3 owner-editable inventory dropdowns:
    1. **Menu & Sold Out → Category** (`src/components/AdminDashboardClient.tsx`): added `POST /api/admin/categories` (same-origin CSRF, auth-gated, Zod `adminCategoryCreateSchema`, Marathi-safe slug fallback, duplicate `409`, `invalidateMenuCache()`) + inline English/Marathi inputs + `Save Category` button (and auto-creation on dish submit if custom is selected). Also fixed `refreshAll` callback dependency so changing `newDishCat` no longer re-fetches all 3 admin APIs.
    2. **Rooms & Lodging → Room Type** (`src/components/AdminRoomsTab.tsx`): relaxed `roomType` in `src/app/api/admin/rooms/route.ts` and `src/app/api/admin/rooms/[id]/route.ts` from `z.enum` to trimmed string (`2–40` chars), widened `RoomType` in `src/lib/lodging-rules.ts`, dynamically lists existing custom types, and updated `roomTypeLabel()` in `src/components/RoomsBookingClient.tsx` so custom types render verbatim instead of falling back to `"AC Room"`.
    3. **Tables & Holds → Table Zone** (`src/components/AdminDashboardClient.tsx`): relaxed `zone` in `adminTableCreateSchema` & `adminTablePatchSchema` (`src/lib/validators.ts`) to trimmed string (`2–40` chars), dynamically lists existing zones alongside the 4 defaults, and keeps newly created custom zones visible & selected immediately.
  - Kept the remaining 8 dropdowns intentionally fixed: `dietType` (FSSAI binary `veg`/`nonveg`), `roomBooking.status` (DB overlap state machine), table `durationMin` (`30m–24h` validated increments), `partySize` (capped by table capacity), `orderType` (checkout workflow), `deliveryLocality` (strict Nighoj-only anti-long-range rule), `paymentMethod` (`Cash`/`UPI on Delivery`), and `/rooms` `guestsFilter`.
- Deployed live as Worker Version `a8fb7a1c-f1f2-4032-a105-190cfc528e14` (`221 ms` startup, `1455.61 KiB` gzipped).

## Transparent Cutout Logo & Icon Refresh (Pass 22)
- Replaced banner/favicon artwork with the owner's new transparent RGBA cutout PNG (`2000×1140` source, trimmed cleanly):
  - `public/images/hotel-jatra-logo.png` (`800×505`, `290,377 B`, transparent PNG)
  - `public/images/hotel-jatra-icon.png` & `src/app/icon.png` (`512×512`, `126,694 B`, transparent PNG)
  - `src/app/apple-icon.png` (`180×180`, `16,851 B`, padded on `#1c120e` espresso)
  - `src/app/favicon.ico` (`16/32/48`, `5,559 B`, transparent multi-size ICO)
- Removed the maroon rectangular boxes in `SiteShell.tsx` (header/footer) and `MenuFlipbook.tsx` (cover/colophon) so the cutout logo floats cleanly with subtle drop shadow; switched `MenuFlipbook.tsx` to read dynamic `settings.logoUrl`.
- Updated default `logoUrl` in `src/lib/d1.ts`, `migrations/0001_init.sql`, `prisma/schema.prisma`, and remote D1 `RestaurantSettings` row `id=1` (`/images/hotel-jatra-logo.png`). Kept old `public/images/hotel-jatra-logo.jpg` during rollover to prevent cached-HTML 404s.
- Deployed live as Worker Version `5fa1d1b2-2afe-4700-85a1-bf05b3ddb413` (`128 ms` startup, `1396.22 KiB` gzipped).

## Admin Menu Categorization & D1/R2-Ready Gallery Tab (Pass 23)
- Reorganized **Admin → Menu & Sold Out** (`src/components/AdminDashboardClient.tsx`):
  - Instant search (English + मराठी + category), diet/availability filter pills (`All`, `Veg`, `Non-Veg`, `Available`, `Sold Out`), scrollable category filter pills with item counts, `Expand All / Collapse All`, collapsible category headings with sold-out counters, FSSAI veg/non-veg dots, Marathi dish names, bold tabular prices, and red tint for Sold Out cards.
- Built full D1-backed **Gallery & Videos** module (`migrations/0006_gallery.sql`, `11` tables, `0.18 MB`, 7 representative photos seeded idempotently):
  - Pure validated helpers & tests: `src/lib/gallery-rules.ts` + `tests/gallery-rules.test.ts` (YouTube watch/short/embed -> `youtube-nocookie`, https/relative URL check, R2 traversal guard).
  - Service with 60s cache + invalidation: `src/lib/gallery-service.ts` (wired into both `/gallery` and `/` `GalleryCarousel`; `GalleryGridClient.tsx` now derives filter pills dynamically from DB categories).
  - APIs: `GET/POST /api/admin/gallery`, `PATCH/DELETE /api/admin/gallery/[id]`, `POST /api/admin/gallery/upload` (auth + CSRF + magic-bytes check for JPG/PNG/WebP/MP4/WebM; gracefully returns `503` until `GALLERY_BUCKET` R2 binding is activated), and `GET /api/gallery/media/[...key]`.
  - Admin UI: `src/components/AdminGalleryTab.tsx` (6th tab `Gallery & Videos` with R2 status banner, `+ Add Custom Category…`, YouTube/URL form, homepage carousel toggle, and `Hold to Delete`).
  - Cloudflare R2 check: account currently returns `[code: 10042]` (`Please enable R2 through the Cloudflare Dashboard`). `GALLERY_BUCKET?: R2Bucket` is typed in `src/lib/d1.ts`; omit `r2_buckets` in `wrangler.jsonc` until owner enables R2 in Dashboard to avoid deploy failure.
- Deployed live as Worker Version `b458c120-984a-4a3e-8e92-9c0ff70b1f44` (`129 ms` startup, `1411.17 KiB` gzipped).

## Load Test Audit & Performance + Admin Speed Overhaul (Pass 24)
- Baseline `npx autocannon -c 100 -a 500` (2027-01-01):
  - `/`: `491/500` `2xx` (`5` non-2xx, `2` timeouts), `p50=3124ms`, `p97.5=10067ms`, `avg=15.57 req/s`
  - `/api/menu`: `464/500` `2xx` (`35` non-2xx, `1` timeout), `p50=896ms`, `p97.5=4940ms`, `avg=24.95 req/s`
  - `/api/availability`: `464/500` `2xx` (`33` non-2xx, `3` timeouts), `p50=1426ms`, `p97.5=6776ms`, `avg=16.04 req/s`
- Fixes applied:
  - In-flight promise deduplication on `getPublicSettings()`, `getMenuCatalog()`, `getLiveFloorStatus()` (default window), and `getGalleryRecords()` (`src/lib/reservations-service.ts`, `src/lib/gallery-service.ts`) to prevent D1 thundering herds under bursts.
  - 5s default floor micro-cache + `invalidateFloorCache()` wired to `POST /api/reservations`, `cancel`, `PATCH /api/admin/reservations/[id]`, `POST /api/admin/tables`, `PATCH /api/admin/tables/[id]`, and `invalidateSettingsCache()`.
  - Public Edge CDN headers ONLY on public GET APIs: `/api/menu` & `/api/settings` (`s-maxage=60, stale-while-revalidate=300`), default `/api/availability` (`s-maxage=5, stale-while-revalidate=15`).
  - Admin security + speed: explicit `Cache-Control: private, no-store` on ALL admin GET APIs (`reservations`, `tables`, `menu`, `rooms`, `gallery`); removed unused `getLiveFloorStatus()` call from `GET /api/admin/reservations` (saving 3–4 D1 queries/request) and sorted bookings `createdAt DESC`; parallelized `/api/admin/invite` fetch inside `Promise.all`, split targeted `refreshTables()` / `refreshMenu()`, and added instant optimistic UI updates with rollback on error in `AdminDashboardClient.tsx`.
- Deployed live as Worker Version `ce2054ba-42db-4119-a84a-35d1b726efc4` (`97 ms` startup, `1428.09 KiB` gzipped).
- Verified Post-Deploy Checks (2027-01-01):
  - `Cache-Control` & `CDN-Cache-Control` live on `/api/menu`, `/api/settings`, `/api/availability`; `GET /api/admin/reservations` (unauth) = `401`.
  - After `npx autocannon -c 100 -a 500`:
    - `/api/menu`: **`non-2xx` dropped `35` → `0`** (`4` timeouts, `p50=3795ms`, routed `CF-RAY ...-AMS`, `Cf-Placement: remote-SIN`, `CF-Cache-Status` empty because `*.workers.dev` bypasses CDN `s-maxage` edge cache without a custom domain zone).
    - `/api/availability`: **`non-2xx` dropped `33` → `22`** (`5` timeouts, `p50=2258ms`).
    - `/`: `479/500` `2xx`, `5` non-2xx, `10` timeouts, `p50=4511ms`, `79 MB` raw over single client Wi-Fi (`~1.97 MB/s`).
  - `npx lighthouse` Mobile on `/`: **Performance `66`**, **Accessibility `93`**, **Best Practices `100`**, **SEO `92`** (`CLS=0`, `TBT=140ms`, `FCP=2.1s`, `LCP=10.8s`, `TTFB=960ms`). Actionable next wins: compress 4 images (`1.1 MB` savings: `family-dining.jpg` 483 KB, `hotel-jatra-logo.png` 290 KB, `hero-feast.jpg` 376 KB, `thali-card.jpg` 151 KB), add `role="img"` on 3 star-rating `div`s, darken `bg-whatsapp` slightly for WCAG AA contrast. Verified `<meta name="description">` IS present in live `/` HTML.
  - Secret scan (redacted, git tracked + history): `.env` NOT tracked (only `.env.example`), `0` private keys in history, `package-lock.json:1226` `AIza` match is a benign `sha512` integrity string. `gitleaks` binary not installed locally.

## WebP Image Optimization, Future Auto-Compression & A11y Fixes (Pass 25)
- Converted & resized all 8 active site images to WebP (**`2.26 MB → 631 KB`, 72% smaller!**):
  - `family-dining.webp` (483 KB → 41 KB, -91%), `hotel-jatra-logo.webp` (290 KB → 28 KB, -90%), `thali-card.webp` (151 KB → 43 KB, -72%), `curry-spread.webp` (98 KB → 32 KB, -67%), `biryani-handi.webp` (219 KB → 73 KB, -67%), `hero-feast.webp` (376 KB → 140 KB, -63%), `naan-platter.webp` (156 KB → 59 KB, -62%), `thali-overhead.webp` (485 KB → 214 KB, -56%).
  - Kept original `.jpg`/`.png` during rollover & kept `hero-feast.jpg` for OpenGraph compatibility (`layout.tsx`).
- Updated all active UI refs (`HeroParallax.tsx` with `fetchPriority="high"`, `page.tsx`, `about/page.tsx`, `SignatureCarousel.tsx`, `MenuFlipbook.tsx`, `gallery-data.ts`, `d1.ts`, `0001_init.sql`, `schema.prisma`) and remote D1 (`RestaurantSettings.logoUrl` + `GalleryItem.src`).
- Added **automatic browser-side WebP compression** (`compressImageToWebp`, max `1600px`, quality `0.82`) inside `AdminGalleryTab.tsx` so every future owner photo upload is auto-compressed before hitting R2!
- Fixed Lighthouse Accessibility findings: added `role="img"` on 3 star-rating `div`s (`page.tsx`) and darkened `--color-whatsapp` `#128c4a` → `#0f763e` (`5.55:1` WCAG AA contrast, `globals.css`).
- Globally installed 17 reviewed markdown skills into `C:\Users\prana_b2roblq\.gemini\config\skills\` (`0` executables): 8 from `obra/superpowers` (`systematic-debugging`, `test-driven-development`, `verification-before-completion`, `brainstorming`, `writing-plans`, `executing-plans`, `requesting-code-review`, `receiving-code-review`) + 9 from `trailofbits/skills` (`sharp-edges`, `differential-review`, `entry-point-analyzer`, `supply-chain-risk-auditor`, `variant-analysis`, `semgrep`, `property-based-testing`, `fp-check`, `second-opinion`).
- Deployed live as Worker Version `c4025d18-fdb6-4211-ace2-8541ab5bbe4e`. After Lighthouse Mobile on `/`: **Accessibility `93 → 100`**, **Best Practices `100`**, **SEO `92`**, **Performance `64`** (LCP **`10.8s → 5.2s`**, TBT **`140ms → 60ms`**, TTI **`11.0s → 6.7s`**, `1.1 MB` image waste eliminated; cold TTFB `2,010ms` outlier on `*.workers.dev`).

## Password Visibility Eye Toggle (Pass 26)
- Added reusable accessible `src/components/PasswordInput.tsx` (`Eye`/`EyeOff` toggle, `aria-label`, `aria-pressed`) across all 6 password/invite-code inputs (`AdminLoginClient.tsx`, `AdminRegisterClient.tsx`, `AdminDashboardClient.tsx` Change Email & Change Password).
- Deployed live as Worker Version `6f909341-a01d-4065-a56f-a74445dcf058` (`149 ms` startup, `1426.11 KiB` gzipped).

## Key Files
- `wrangler.jsonc` & `open-next.config.ts` — Cloudflare Workers + D1 + static assets + observability/traces enabled.
- `migrations/0001_init.sql` — D1/SQLite DDL schema matching `prisma/schema.prisma`.
- `src/lib/d1.ts` — Typed D1 binding helper (`getD1`, `getCfEnv`, `mapSettings`, `asBool`, `asIso`).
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
