import { prisma } from "@/lib/prisma";
import { getPublicSettings } from "@/lib/reservations-service";
import { MenuCatalogClient } from "@/components/MenuCatalogClient";
import { SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const [settings, categories, items] = await Promise.all([
    getPublicSettings(),
    prisma.menuCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.menuItem.findMany({
      where: { isAvailable: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { category: { select: { slug: true, name: true } } },
    }),
  ]);

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
            Digital Menu Card · Live Database
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-ink sm:text-5xl">
            Hotel Jatra Menu &amp; WhatsApp Ordering
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            Add dishes to your bag for Home Delivery in Nighoj, quick Takeaway parcel, or Dine-In pre-order — sent directly on WhatsApp.
          </p>
        </div>
        <MenuCatalogClient categories={categories} items={items} settings={settings} />
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
    </>
  );
}
