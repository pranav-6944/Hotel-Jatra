"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Flame,
  LayoutGrid,
  MessageCircle,
  Printer,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { MenuFlipbook, type MenuCategoryRow, type MenuItemRow } from "./MenuFlipbook";
import {
  LiquidHeartButton,
  SearchExpand,
  ToggleSquash,
  VelocityTiltCard,
} from "./MotionPrimitives";
import {
  ALLOWED_DELIVERY_PIN,
  MAX_DELIVERY_ITEMS,
  MIN_DELIVERY_ORDER_INR,
  NIGHOJ_LOCALITIES,
  OUTSIDE_NIGHOJ_OPTION,
  validateHomeDeliveryOrder,
} from "@/lib/delivery-rules";
import { buildWhatsAppUrl, formatINR, formatOrderBagMessage } from "@/lib/whatsapp";
import type { PublicSiteSettings } from "./SiteShell";

export function MenuCatalogClient({
  categories,
  items,
  settings,
  initialView = "book",
}: {
  categories: MenuCategoryRow[];
  items: MenuItemRow[];
  settings: PublicSiteSettings;
  initialView?: "book" | "grid";
}) {
  const [viewMode, setViewMode] = useState<"book" | "grid">(initialView);
  const [activeCat, setActiveCat] = useState("all");
  const [diet, setDiet] = useState<"all" | "veg" | "nonveg" | "signature">("all");
  const [query, setQuery] = useState("");
  const [bag, setBag] = useState<Map<number, number>>(new Map());
  const [bagOpen, setBagOpen] = useState(false);
  const [orderType, setOrderType] = useState<"Home Delivery" | "Takeaway / Parcel">("Home Delivery");
  const [guestName, setGuestName] = useState("");
  const [deliveryLocality, setDeliveryLocality] = useState<string>(NIGHOJ_LOCALITIES[0]);
  const [deliveryPin, setDeliveryPin] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [confirmedInsideNighoj, setConfirmedInsideNighoj] = useState(false);
  const [guestPhone, setGuestPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"Cash on Delivery" | "UPI on Delivery">("Cash on Delivery");
  const [orderNotes, setOrderNotes] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [lastOrderUrl, setLastOrderUrl] = useState<string | null>(null);
  const [lastOrderRef, setLastOrderRef] = useState<string | null>(null);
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

  function buildCheckoutUrl(orderRef: string) {
    const cleanPhone = guestPhone.replace(/\D/g, "").slice(-10);
    return buildWhatsAppUrl(
      settings.whatsappNumber,
      formatOrderBagMessage({
        restaurantName: settings.name,
        orderRef,
        orderType,
        guestName: guestName.trim(),
        guestPhone: cleanPhone,
        deliveryLocality: orderType === "Home Delivery" ? deliveryLocality : undefined,
        deliveryPin: orderType === "Home Delivery" ? deliveryPin.replace(/\D/g, "") : undefined,
        deliveryAddress: orderType === "Home Delivery" ? deliveryAddress.trim() : undefined,
        paymentMethod,
        notes: orderNotes.trim() || undefined,
        items: bagList.map((b) => ({ name: b.item.name, qty: b.qty, priceInr: b.item.priceInr })),
        isSamplePricing: settings.isSamplePricing,
      })
    );
  }

  function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError("");
    if (bagCount === 0) {
      setCheckoutError("Please add at least one dish first.");
      return;
    }
    if (guestName.trim().length < 2) {
      setCheckoutError("Please enter your full name.");
      return;
    }
    const digits = guestPhone.replace(/\D/g, "");
    const norm = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
    if (!/^[6-9]\d{9}$/.test(norm)) {
      setCheckoutError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (orderType === "Home Delivery") {
      const ruleCheck = validateHomeDeliveryOrder({
        orderType,
        locality: deliveryLocality,
        pinCode: deliveryPin,
        address: deliveryAddress,
        subtotalInr: bagTotal,
        itemsCount: bagCount,
        confirmedInsideNighoj,
      });
      if (!ruleCheck.ok) {
        setCheckoutError(ruleCheck.error);
        return;
      }
    }
    const ref = `HJ-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const url = buildCheckoutUrl(ref);
    setLastOrderRef(ref);
    setLastOrderUrl(url);
    window.open(url, "_blank", "noopener,noreferrer");
  }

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
            onClick={() => {
              if (viewMode === "book") {
                setViewMode("grid");
                window.setTimeout(() => window.print(), 80);
              } else {
                window.print();
              }
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border-warm bg-card px-4 text-xs font-bold hover:border-crimson"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Menu
          </button>
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="inline-flex min-h-9 items-center gap-2 rounded-full bg-whatsapp px-4 text-xs font-bold text-white hover:bg-whatsapp-hover"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            Checkout ({bagCount})
          </button>
        </div>
      </div>

      {/* View Switch: Printed Menu Book vs Order Card Grid */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 rounded-full border border-border-warm bg-sand p-1"
          role="tablist"
          aria-label="Menu view mode"
        >
          {(
            [
              { id: "book", label: "Menu Book", icon: BookOpen },
              { id: "grid", label: "Card Grid & Search", icon: LayoutGrid },
            ] as const
          ).map((mode) => {
            const active = viewMode === mode.id;
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(mode.id)}
                className={`relative inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors sm:text-sm ${
                  active ? "text-brass-light" : "text-ink-muted hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="menuViewPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-espresso shadow-sm"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">{mode.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-ink-muted">
          {viewMode === "book"
            ? "Flip pages like a real hotel menu — tap Add + anytime for delivery."
            : "Search, filter veg/non-veg, and build your WhatsApp order fast."}
        </p>
      </div>

      {viewMode === "book" ? (
        <MenuFlipbook
          categories={categories}
          items={items}
          settings={settings}
          bag={bag}
          onUpdateQty={updateQty}
        />
      ) : (
        <>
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
        </>
      )}

      {/* Sticky Floating Checkout Bar — always visible once items are added */}
      <AnimatePresence>
        {bagCount > 0 && !bagOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="no-print fixed right-3 bottom-[70px] left-3 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-brass-light/40 bg-espresso px-4 py-3 text-ivory shadow-2xl sm:right-auto sm:bottom-6 sm:left-1/2 sm:w-full sm:-translate-x-1/2"
          >
            <div>
              <div className="text-xs font-bold text-brass-light">
                {bagCount} {bagCount === 1 ? "item" : "items"} · {orderType}
              </div>
              <div className="text-base font-extrabold text-white tabular-nums">
                {formatINR(bagTotal)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setLastOrderUrl(null);
                setCheckoutError("");
                setBagOpen(true);
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-bold text-white shadow transition hover:bg-whatsapp-hover"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Checkout →
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Home Delivery / Parcel WhatsApp Checkout Drawer */}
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
              aria-label="Home delivery checkout"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl"
            >
              <div className="flex items-center justify-between bg-espresso px-5 py-4 text-ivory">
                <div>
                  <h2 className="font-display text-xl font-bold">Delivery Checkout</h2>
                  <p className="text-[11px] text-brass-light">Sends straight to Hotel Jatra on WhatsApp</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBagOpen(false)}
                  aria-label="Close checkout"
                  className="rounded-full p-1.5 hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {bagList.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border-warm p-6 text-center text-sm text-ink-muted">
                    No dishes added yet. Tap &ldquo;Add +&rdquo; on dishes for Home Delivery or Takeaway parcel. (Dine-in guests can simply browse!)
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {bagList.map(({ item, qty }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-card p-3"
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
                    ))}
                  </div>
                )}

                {lastOrderUrl && lastOrderRef ? (
                  <div role="status" className="space-y-3 rounded-2xl border-2 border-emerald-500/50 bg-emerald-50 p-4 text-emerald-950">
                    <h3 className="font-display text-lg font-bold">Order Ready ({lastOrderRef})</h3>
                    <p className="text-xs">
                      Tap below if WhatsApp didn&apos;t open automatically. Your complete order &amp; delivery address are pre-filled for the owner.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={lastOrderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full bg-whatsapp px-4 text-xs font-bold text-white"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        Open WhatsApp Again
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setBag(new Map());
                          setLastOrderUrl(null);
                          setBagOpen(false);
                        }}
                        className="inline-flex min-h-10 items-center rounded-full border border-emerald-700 px-4 text-xs font-bold text-emerald-900"
                      >
                        Clear Bag
                      </button>
                    </div>
                  </div>
                ) : (
                  bagList.length > 0 && (
                    <form id="deliveryCheckoutForm" onSubmit={handleCheckoutSubmit} className="space-y-3 rounded-2xl border border-border-warm bg-card p-4">
                      <div>
                        <label htmlFor="orderTypeSelect" className="block text-xs font-bold text-ink">
                          Order Type *
                        </label>
                        <select
                          id="orderTypeSelect"
                          value={orderType}
                          onChange={(e) =>
                            setOrderType(e.target.value as "Home Delivery" | "Takeaway / Parcel")
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                        >
                          <option value="Home Delivery">Home Delivery (Nighoj Area)</option>
                          <option value="Takeaway / Parcel">Takeaway / Self-Pickup Parcel</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="orderName" className="block text-xs font-bold text-ink">
                          Your Full Name *
                        </label>
                        <input
                          id="orderName"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="e.g. Swapnil Shinde"
                          className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                        />
                      </div>

                      <div>
                        <label htmlFor="orderPhone" className="block text-xs font-bold text-ink">
                          Mobile Number *
                        </label>
                        <input
                          id="orderPhone"
                          type="tel"
                          inputMode="numeric"
                          required
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="10-digit mobile number"
                          className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                        />
                      </div>

                      {orderType === "Home Delivery" && (
                        <div className="space-y-3 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-3">
                          <div className="text-[11px] font-bold text-amber-950">
                            Home Delivery Limits: Nighoj Only (PIN {ALLOWED_DELIVERY_PIN}) · Min {formatINR(MIN_DELIVERY_ORDER_INR)} · Max {MAX_DELIVERY_ITEMS} items
                          </div>

                          <div>
                            <label htmlFor="deliveryLocality" className="block text-xs font-bold text-ink">
                              Delivery Area / Locality *
                            </label>
                            <select
                              id="deliveryLocality"
                              value={deliveryLocality}
                              onChange={(e) => {
                                setDeliveryLocality(e.target.value);
                                setCheckoutError("");
                              }}
                              className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                            >
                              {NIGHOJ_LOCALITIES.map((loc) => (
                                <option key={loc} value={loc}>
                                  {loc}
                                </option>
                              ))}
                              <option value={OUTSIDE_NIGHOJ_OPTION}>
                                Outside Nighoj / Another Village
                              </option>
                            </select>
                          </div>

                          {deliveryLocality === OUTSIDE_NIGHOJ_OPTION ? (
                            <div role="alert" className="space-y-2 rounded-xl bg-red-100 p-3 text-xs font-bold text-red-900">
                              <p>
                                Order rejected: Home Delivery is strictly available ONLY inside Nighoj village (PIN {ALLOWED_DELIVERY_PIN}). Outside-village deliveries are not accepted.
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setOrderType("Takeaway / Parcel");
                                  setCheckoutError("");
                                }}
                                className="rounded-full bg-espresso px-3 py-1.5 text-[11px] font-bold text-brass-light"
                              >
                                Switch to Takeaway / Self-Pickup
                              </button>
                            </div>
                          ) : (
                            <>
                              <div>
                                <label htmlFor="deliveryPin" className="block text-xs font-bold text-ink">
                                  PIN Code * (Nighoj Only: {ALLOWED_DELIVERY_PIN})
                                </label>
                                <input
                                  id="deliveryPin"
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  required
                                  value={deliveryPin}
                                  onChange={(e) => {
                                    setDeliveryPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                                    setCheckoutError("");
                                  }}
                                  placeholder="Enter 414306"
                                  className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm tabular-nums"
                                />
                                {deliveryPin.length === 6 && deliveryPin !== ALLOWED_DELIVERY_PIN && (
                                  <p role="alert" className="mt-1 text-[11px] font-bold text-red-800">
                                    PIN {deliveryPin} is outside Nighoj — delivery rejected. Only {ALLOWED_DELIVERY_PIN} is accepted.
                                  </p>
                                )}
                              </div>

                              <div>
                                <label htmlFor="deliveryAddr" className="block text-xs font-bold text-ink">
                                  House / Landmark Inside Nighoj *
                                </label>
                                <textarea
                                  id="deliveryAddr"
                                  rows={2}
                                  required
                                  value={deliveryAddress}
                                  onChange={(e) => setDeliveryAddress(e.target.value)}
                                  placeholder="House/shop, road or nearby landmark inside Nighoj..."
                                  className="mt-1 w-full rounded-xl border border-border-warm bg-white px-3 py-2 text-sm"
                                />
                              </div>

                              <label className="flex items-start gap-2 text-[11px] font-semibold text-ink">
                                <input
                                  type="checkbox"
                                  checked={confirmedInsideNighoj}
                                  onChange={(e) => setConfirmedInsideNighoj(e.target.checked)}
                                  className="mt-0.5 h-4 w-4 accent-crimson"
                                />
                                <span>
                                  I confirm my address is inside Nighoj village limits (PIN {ALLOWED_DELIVERY_PIN}). Outside orders will be rejected.
                                </span>
                              </label>
                            </>
                          )}

                          {bagTotal < MIN_DELIVERY_ORDER_INR && (
                            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[11px] font-bold text-red-800">
                              Minimum for Home Delivery is {formatINR(MIN_DELIVERY_ORDER_INR)}. Add {formatINR(MIN_DELIVERY_ORDER_INR - bagTotal)} more or switch to Takeaway.
                            </p>
                          )}
                          {bagCount > MAX_DELIVERY_ITEMS && (
                            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[11px] font-bold text-red-800">
                              Limit exceeded: max {MAX_DELIVERY_ITEMS} items per online delivery. Call us for bulk orders.
                            </p>
                          )}
                        </div>
                      )}

                      <div>
                        <label htmlFor="paymentMethod" className="block text-xs font-bold text-ink">
                          Payment Preference
                        </label>
                        <select
                          id="paymentMethod"
                          value={paymentMethod}
                          onChange={(e) =>
                            setPaymentMethod(e.target.value as "Cash on Delivery" | "UPI on Delivery")
                          }
                          className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                        >
                          <option value="Cash on Delivery">Cash on Delivery</option>
                          <option value="UPI on Delivery">UPI / PhonePe / GPay on Delivery</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="orderNotes" className="block text-xs font-bold text-ink">
                          Cooking Notes (Optional)
                        </label>
                        <input
                          id="orderNotes"
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          placeholder="Less spicy, extra bhakri, etc."
                          className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                        />
                      </div>

                      {checkoutError && (
                        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
                          {checkoutError}
                        </p>
                      )}
                    </form>
                  )
                )}
              </div>

              {bagList.length > 0 && !lastOrderUrl && (
                <div className="space-y-3 border-t border-border-warm bg-card p-5">
                  <div className="flex items-center justify-between font-extrabold">
                    <span>Estimated Subtotal</span>
                    <span className="tabular-nums">{formatINR(bagTotal)}</span>
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    No online payment required now — final bill &amp; delivery time are confirmed directly on WhatsApp.
                  </p>
                  <button
                    type="submit"
                    form="deliveryCheckoutForm"
                    disabled={
                      orderType === "Home Delivery" &&
                      (deliveryLocality === OUTSIDE_NIGHOJ_OPTION ||
                        (deliveryPin.length === 6 && deliveryPin !== ALLOWED_DELIVERY_PIN) ||
                        bagTotal < MIN_DELIVERY_ORDER_INR ||
                        bagCount > MAX_DELIVERY_ITEMS)
                    }
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-whatsapp text-sm font-bold text-white transition hover:bg-whatsapp-hover disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Place {orderType} Order on WhatsApp
                  </button>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
