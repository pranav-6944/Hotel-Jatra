import { getMenuCatalog, getPublicSettings } from "@/lib/reservations-service";
import { MenuCatalogClient } from "@/components/MenuCatalogClient";
import { MobileStickyBar, SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const [settings, catalog, params] = await Promise.all([
    getPublicSettings(),
    getMenuCatalog({ onlyAvailable: true }),
    searchParams,
  ]);
  const initialView = params.view === "grid" ? "grid" : "book";

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
            Digital Menu Card · Live Cloudflare D1
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-ink sm:text-5xl">
            Menu Card &amp; Home Delivery Checkout
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            <strong>Visiting the restaurant?</strong> Flip through our printed-style Menu Book — no need to order online!{" "}
            <strong>Want Home Delivery or Parcel?</strong> Tap <span className="font-bold text-ink">Add +</span> on dishes and hit the green <span className="font-bold text-whatsapp">Checkout</span> bar at the bottom to send your full order directly to our WhatsApp.
          </p>
        </div>
        <MenuCatalogClient
          categories={catalog.categories}
          items={catalog.items}
          settings={settings}
          initialView={initialView}
        />
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
      <MobileStickyBar settings={settings} />
    </>
  );
}
