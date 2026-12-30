"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Flame,
  MessageCircle,
  Printer,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import {
  LiquidHeartButton,
  SearchExpand,
  ToggleSquash,
  VelocityTiltCard,
} from "./MotionPrimitives";
import { buildWhatsAppUrl, formatINR, formatOrderBagMessage } from "@/lib/whatsapp";
import type { PublicSiteSettings } from "./SiteShell";

interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  marathiName: string;
}

interface MenuItemRow {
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

export function MenuCatalogClient({
  categories,
  items,
  settings,
}: {
  categories: CategoryRow[];
  items: MenuItemRow[];
  settings: PublicSiteSettings;
}) {
  const [activeCat, setActiveCat] = useState("all");
  const [diet, setDiet] = useState<"all" | "veg" | "nonveg" | "signature">("all");
  const [query, setQuery] = useState("");
  const [bag, setBag] = useState<Map<number, number>>(new Map());
  const [bagOpen, setBagOpen] = useState(false);
  const [orderType, setOrderType] = useState<"Home Delivery" | "Takeaway / Parcel" | "Dine-In Pre-Order">("Home Delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("hj_fav_dishes");
      if (saved) setFavorites(JSON.parse(saved) as number[]);
    } catch {
      // Ignore storage errors on restricted browsers
    }
  }, []);

  function toggleFavorite(id: number) {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem("hj_fav_dishes", JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCat !== "all" && item.category.slug !== activeCat) return false;
      if (diet === "veg" && item.dietType !== "veg") return false;
      if (diet === "nonveg" && item.dietType !== "nonveg") return false;
      if (diet === "signature" && !item.isSignature) return false;
      if (q) {
        const hay = `${item.name} ${item.marathiName} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeCat, diet, query]);

  const bagList = useMemo(() => {
    const list: { item: MenuItemRow; qty: number }[] = [];
    for (const [id, qty] of bag.entries()) {
      const found = items.find((i) => i.id === id);
      if (found && qty > 0) list.push({ item: found, qty });
    }
    return list;
  }, [bag, items]);

  const bagCount = bagList.reduce((sum, x) => sum + x.qty, 0);
  const bagTotal = bagList.reduce((sum, x) => sum + x.item.priceInr * x.qty, 0);

  function updateQty(id: number, delta: number) {
    setBag((prev) => {
      const next = new Map(prev);
      const q = (next.get(id) ?? 0) + delta;
      if (q <= 0) next.delete(id);
      else next.set(id, q);
      return next;
    });
  }

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    formatOrderBagMessage({
      restaurantName: settings.name,
      orderType,
      items: bagList.map((b) => ({ name: b.item.name, qty: b.qty, priceInr: b.item.priceInr })),
      deliveryAddress: orderType === "Home Delivery" ? deliveryAddress.trim() : undefined,
      guestPhone: guestPhone.trim() || undefined,
      isSamplePricing: settings.isSamplePricing,
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brass/35 bg-brass-soft/45 px-4 py-3 text-sm">
        <div className="inline-flex items-center gap-2 font-semibold text-ink">
          <Truck className="h-4 w-4 text-crimson" aria-hidden="true" />
          <span>{settings.homeDeliveryNote}</span>
        </div>
        <div className="no-print flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border-warm bg-card px-4 text-xs font-bold hover:border-crimson"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Menu
          </button>
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="inline-flex min-h-9 items-center gap-2 rounded-full bg-espresso px-4 text-xs font-bold text-brass-light"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            WhatsApp Bag ({bagCount})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" role="tablist" aria-label="Menu categories">
          {[{ id: "all", slug: "all", name: "All Dishes" }, ...categories].map((c) => {
            const selected = activeCat === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveCat(c.slug)}
                className={`relative min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-bold transition-colors sm:min-h-10 sm:px-4 sm:text-sm ${
                  selected
                    ? "border-espresso text-brass-light"
                    : "border-border-warm bg-card text-ink-muted hover:border-crimson hover:text-crimson"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="menuCatPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-0 rounded-full bg-espresso"
                  />
                )}
                <span className="relative z-10">{c.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ToggleSquash
              checked={diet === "veg"}
              onChange={(on) => setDiet(on ? "veg" : "all")}
              label="Veg Only"
            />
            {(
              [
                { id: "nonveg", label: "Non-Veg" },
                { id: "signature", label: "Chef Specials" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={diet === f.id}
                onClick={() => setDiet(diet === f.id ? "all" : f.id)}
                className={`min-h-9 rounded-full border px-3.5 text-xs font-bold transition ${
                  diet === f.id
                    ? "border-brass bg-brass-soft text-ink"
                    : "border-border-warm bg-card text-ink-muted"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <SearchExpand
            id="menuSearch"
            value={query}
            onChange={setQuery}
            placeholder="Search thali, bhakri..."
          />
        </div>
      </div>

      {/* Menu Cards Grid — compact 2-column density on mobile */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        {filtered.map((item) => {
          const qty = bag.get(item.id) ?? 0;
          return (
            <VelocityTiltCard key={item.id} className="h-full">
              <motion.article
                layout
                className="flex h-full flex-col justify-between gap-2.5 rounded-2xl border border-border-warm bg-card p-3 shadow-sm transition hover:border-brass hover:shadow-md sm:gap-4 sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className={`fssai-mark ${item.dietType === "veg" ? "text-veg" : "text-crimson"}`}
                        title={item.dietType === "veg" ? "Vegetarian" : "Non-Vegetarian"}
                      />
                      {item.isSignature && (
                        <span className="hidden rounded-full bg-brass-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6d4506] sm:inline">
                          Special
                        </span>
                      )}
                    </div>
                    <div className="inline-flex items-center gap-1">
                      {item.spiceLevel > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-crimson sm:text-xs">
                          <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                          {item.spiceLevel === 3 ? "Hot" : item.spiceLevel === 2 ? "Med" : "Mild"}
                        </span>
                      )}
                      <span className="no-print">
                        <LiquidHeartButton
                          dishId={item.id}
                          name={item.name}
                          active={favorites.includes(item.id)}
                          onToggle={toggleFavorite}
                        />
                      </span>
                    </div>
                  </div>
                <h3 className="mt-2 font-display text-sm font-bold leading-snug text-ink sm:mt-3 sm:text-xl">
                  {item.name}
                </h3>
                {item.marathiName && (
                  <p className="font-marathi text-[11px] font-semibold text-crimson line-clamp-1 sm:text-xs">
                    {item.marathiName}
                  </p>
                )}
                <p className="mt-1 text-xs leading-snug text-ink-muted line-clamp-2 sm:mt-2 sm:text-sm sm:line-clamp-none">
                  {item.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-dashed border-border-warm pt-2.5 sm:pt-3.5">
                <span className="text-sm font-extrabold text-ink tabular-nums sm:text-lg">
                  {formatINR(item.priceInr)}
                </span>
                {qty > 0 ? (
                  <div className="no-print inline-flex items-center gap-0.5 rounded-full bg-espresso px-1 py-0.5 text-brass-light sm:gap-1 sm:px-1.5 sm:py-1">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      aria-label={`Remove one ${item.name}`}
                      className="h-6 w-6 rounded-full text-xs font-bold text-white hover:bg-white/15 sm:h-7 sm:w-7"
                    >
                      −
                    </button>
                    <span className="min-w-4 text-center text-xs font-bold tabular-nums sm:min-w-5 sm:text-sm">{qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      aria-label={`Add one more ${item.name}`}
                      className="h-6 w-6 rounded-full text-xs font-bold text-white hover:bg-white/15 sm:h-7 sm:w-7"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, 1)}
                    className="no-print min-h-8 rounded-full border border-border-warm bg-ivory px-3 text-[11px] font-bold text-ink transition hover:border-crimson hover:text-crimson sm:min-h-9 sm:px-4 sm:text-xs"
                  >
                    Add +
                  </button>
                )}
              </div>
              </motion.article>
            </VelocityTiltCard>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border-warm py-12 text-center text-sm text-ink-muted">
          No dishes match your filter. Try clearing the search box.
        </div>
      )}

      {/* WhatsApp Delivery / Order Bag Drawer */}
      <AnimatePresence>
        {bagOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="no-print fixed inset-0 z-[100] flex justify-end bg-[#140c08]/65 backdrop-blur-sm"
            onClick={() => setBagOpen(false)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="WhatsApp order bag"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl"
            >
              <div className="flex items-center justify-between bg-espresso px-5 py-4 text-ivory">
                <h2 className="font-display text-xl font-bold">WhatsApp Order Bag</h2>
                <button
                  type="button"
                  onClick={() => setBagOpen(false)}
                  aria-label="Close bag"
                  className="rounded-full p-1.5 hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {bagList.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border-warm p-6 text-center text-sm text-ink-muted">
                    Tap &ldquo;Add +&rdquo; on any dish to build a Home Delivery, Takeaway, or Pre-Order message for WhatsApp.
                  </p>
                ) : (
                  bagList.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-card p-3.5"
                    >
                      <div>
                        <div className="text-sm font-bold text-ink">{item.name}</div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          {formatINR(item.priceInr)} × {qty} = {formatINR(item.priceInr * qty)}
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1 rounded-full bg-espresso px-1.5 py-1 text-brass-light">
                        <button type="button" onClick={() => updateQty(item.id, -1)} className="h-6 w-6 text-white">−</button>
                        <span className="min-w-4 text-center text-xs font-bold">{qty}</span>
                        <button type="button" onClick={() => updateQty(item.id, 1)} className="h-6 w-6 text-white">+</button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3 border-t border-border-warm bg-card p-5">
                <div>
                  <label htmlFor="orderTypeSelect" className="block text-xs font-bold text-ink">
                    Order Type
                  </label>
                  <select
                    id="orderTypeSelect"
                    value={orderType}
                    onChange={(e) =>
                      setOrderType(
                        e.target.value as "Home Delivery" | "Takeaway / Parcel" | "Dine-In Pre-Order"
                      )
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                  >
                    <option value="Home Delivery">Home Delivery (Nighoj Area)</option>
                    <option value="Takeaway / Parcel">Takeaway / Parcel</option>
                    <option value="Dine-In Pre-Order">Dine-In Pre-Order</option>
                  </select>
                </div>

                {orderType === "Home Delivery" && (
                  <div>
                    <label htmlFor="deliveryAddr" className="block text-xs font-bold text-ink">
                      Delivery Landmark / Address
                    </label>
                    <input
                      id="deliveryAddr"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Near landmark, village / road..."
                      className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="orderPhone" className="block text-xs font-bold text-ink">
                    Your Mobile (Optional)
                  </label>
                  <input
                    id="orderPhone"
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-border-warm pt-2 font-extrabold">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatINR(bagTotal)}</span>
                </div>

                <a
                  href={bagCount > 0 ? whatsappUrl : "#"}
                  target={bagCount > 0 ? "_blank" : undefined}
                  rel={bagCount > 0 ? "noopener noreferrer" : undefined}
                  aria-disabled={bagCount === 0}
                  onClick={(e) => {
                    if (bagCount === 0) e.preventDefault();
                  }}
                  className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-whatsapp text-sm font-bold text-white transition ${
                    bagCount > 0 ? "hover:bg-whatsapp-hover" : "opacity-50 cursor-not-allowed"
                  }`}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Send {orderType} on WhatsApp
                </a>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
