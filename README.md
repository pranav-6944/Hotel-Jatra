# Hotel Jatra (हॉटेल जत्रा) — Full-Stack Web App

Modern full-stack restaurant website built with **Next.js (App Router) + TypeScript + Tailwind CSS v4 + Framer Motion + Prisma ORM** (SQLite locally for zero Docker setup, 1-line switch to **Neon / Supabase PostgreSQL** in production).

## Pages
- `/` — Hero (scroll parallax), Live table availability counts, Signature dishes carousel, Heritage & family dining, Community highlights + Direct Google Maps review card, Embedded map & Footer.
- `/menu` — Full database-backed menu card with Veg/Non-Veg/Special filters, search, print view & **WhatsApp Order Bag** (Home Delivery / Takeaway / Dine-In Pre-Order).
- `/book` — **Zero-Login Live Table Floor Plan** (click any green empty table to book instantly; strict **24-hour window**, **1 active booking per phone in 24h**, **90-min slot**, **20-min auto-release** grace period).
- `/booking/[ref]?t=<token>` — Token-gated guest status & self-cancel page (no login).
- `/about` — Hotel Jatra story & Nighoj landmark guide.
- `/contact` — Owner contact, phone, Home Delivery via WhatsApp, Google Maps embed & Review composer.
- `/admin/login` & `/admin` — Protected Staff/Owner management console (live bookings, table holds/cleaning, menu CRUD & sold-out toggle, owner & 24h booking policy settings).

## Quick Start
```bash
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open `http://localhost:3000`. Staff dashboard: `http://localhost:3000/admin/login` (default seed credentials are in `.env` / `.env.example` — **change immediately before deploying**).

## Switch to Production PostgreSQL
1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set a Neon/Supabase/Vercel Postgres `DATABASE_URL` and strong random `SESSION_SECRET` (32+ bytes).
3. Run `npx prisma db push && npx tsx prisma/seed.ts`.

## Pending Owner Confirmation
- Confirm active phone/WhatsApp number (`+91 88055 67456` from public directory `myahmednagar.com`).
- Set owner's personal name in `/admin` → Owner & 24h Rules.
- Confirm exact PIN code (`414302` / `414306`), opening hours, and real menu prices (then turn off "Show Sample Price Notice").
- Upload/replace `public/images/hotel-jatra-logo.svg` with the owner's official logo.
