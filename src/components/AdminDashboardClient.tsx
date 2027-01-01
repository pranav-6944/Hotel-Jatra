"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  ChevronDown,
  ChevronUp,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  Settings,
  Utensils,
  X,
} from "lucide-react";
import { buildWhatsAppUrl, formatINR } from "@/lib/whatsapp";
import { AdminGalleryTab } from "./AdminGalleryTab";
import { AdminRoomsTab } from "./AdminRoomsTab";
import { HoldToConfirmButton } from "./MotionPrimitives";
import { PasswordInput } from "./PasswordInput";

interface AdminReservation {
  id: string;
  refCode: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  startAt: string;
  status: string;
  notes: string;
  table: { id: number; code: string; zone: string; capacity: number };
}

interface AdminTable {
  id: number;
  code: string;
  label: string;
  zone: string;
  capacity: number;
  isActive: boolean;
  manualStatus: string;
}

interface AdminMenuItem {
  id: number;
  name: string;
  marathiName: string;
  priceInr: number;
  dietType: string;
  isAvailable: boolean;
  isSignature: boolean;
  category: { id: number; name: string };
}

interface AdminSettings {
  ownerName: string;
  phoneDisplay: string;
  phoneTel: string;
  whatsappNumber: string;
  addressLine1: string;
  addressLine2: string;
  hoursDisplay: string;
  homeDeliveryNote: string;
  logoUrl: string;
  googleMapsUrl: string;
  googleReviewUrl: string;
  isSamplePricing: boolean;
  maxAdvanceHours: number;
  slotDurationMin: number;
  gracePeriodMin: number;
}

const DEFAULT_TABLE_ZONES = ["Family Hall", "AC Section", "Garden Area", "Celebration"] as const;
const CUSTOM_OPTION = "__CUSTOM__";

type TabId = "bookings" | "tables" | "menu" | "rooms" | "gallery" | "settings";

export function AdminDashboardClient({
  staffName,
  staffEmail,
  staffRole,
  initialSettings,
}: {
  staffName: string;
  staffEmail: string;
  staffRole: string;
  initialSettings: AdminSettings;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("bookings");
  const [reservations, setReservations] = useState<AdminReservation[]>([]);
  const [tables, setTables] = useState<AdminTable[]>([]);
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [settings, setSettings] = useState<AdminSettings>(initialSettings);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);

  const [newDishName, setNewDishName] = useState("");
  const [newDishPrice, setNewDishPrice] = useState("250");
  const [newDishDiet, setNewDishDiet] = useState<"veg" | "nonveg">("veg");
  const [newDishCat, setNewDishCat] = useState("");
  const [menuSearch, setMenuSearch] = useState("");
  const [menuCatFilter, setMenuCatFilter] = useState<string>("all");
  const [menuStatusFilter, setMenuStatusFilter] = useState<"all" | "veg" | "nonveg" | "available" | "soldout">("all");
  const [collapsedCats, setCollapsedCats] = useState<Record<number, boolean>>({});
  const [customCatName, setCustomCatName] = useState("");
  const [customCatMarathi, setCustomCatMarathi] = useState("");
  const [newTableCode, setNewTableCode] = useState("");
  const [newTableLabel, setNewTableLabel] = useState("");
  const [newTableZone, setNewTableZone] = useState<string>(DEFAULT_TABLE_ZONES[0]);
  const [customTableZone, setCustomTableZone] = useState("");
  const [newTableCap, setNewTableCap] = useState("4");
  const [currentEmail, setCurrentEmail] = useState(staffEmail);
  const [newEmail, setNewEmail] = useState("");
  const [emailPw, setEmailPw] = useState("");
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [inviteActive, setInviteActive] = useState(false);
  const [inviteUpdatedAt, setInviteUpdatedAt] = useState<string | null>(null);
  const [generatedInviteCode, setGeneratedInviteCode] = useState<string | null>(null);
  const [customInviteCode, setCustomInviteCode] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const refreshTables = useCallback(async () => {
    const resT = await fetch("/api/admin/tables", { cache: "no-store" });
    if (resT.ok) {
      const d = (await resT.json()) as { tables: AdminTable[] };
      setTables(d.tables);
    }
  }, []);

  const refreshMenu = useCallback(async () => {
    const resM = await fetch("/api/admin/menu", { cache: "no-store" });
    if (resM.ok) {
      const d = (await resM.json()) as { items: AdminMenuItem[]; categories: { id: number; name: string }[] };
      setMenuItems(d.items);
      setCategories(d.categories);
      setNewDishCat((prev) => prev || (d.categories[0] ? String(d.categories[0].id) : ""));
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const invitePromise =
        staffRole === "OWNER" ? fetch("/api/admin/invite", { cache: "no-store" }) : Promise.resolve(null);
      const [resR, resT, resM, resI] = await Promise.all([
        fetch("/api/admin/reservations", { cache: "no-store" }),
        fetch("/api/admin/tables", { cache: "no-store" }),
        fetch("/api/admin/menu", { cache: "no-store" }),
        invitePromise,
      ]);
      if (resR.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (resR.ok) {
        const d = (await resR.json()) as { reservations: AdminReservation[]; settings: AdminSettings };
        setReservations(d.reservations);
        setSettings(d.settings);
      }
      if (resT.ok) {
        const d = (await resT.json()) as { tables: AdminTable[] };
        setTables(d.tables);
      }
      if (resM.ok) {
        const d = (await resM.json()) as { items: AdminMenuItem[]; categories: { id: number; name: string }[] };
        setMenuItems(d.items);
        setCategories(d.categories);
        setNewDishCat((prev) => prev || (d.categories[0] ? String(d.categories[0].id) : ""));
      }
      if (resI?.ok) {
        const d = (await resI.json()) as { isActive: boolean; updatedAt: string | null };
        setInviteActive(d.isActive);
        setInviteUpdatedAt(d.updatedAt);
      }
    } finally {
      setLoading(false);
    }
  }, [router, staffRole]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  async function updateReservationStatus(id: string, status: string) {
    const prev = reservations;
    setReservations((list) => list.map((r) => (r.id === id ? { ...r, status } : r)));
    const res = await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      flash(`Booking marked ${status}.`);
    } else {
      setReservations(prev);
      flash("Could not update booking.");
    }
  }

  async function updateTableStatus(id: number, manualStatus: "OPEN" | "HOLD" | "CLEANING") {
    const prev = tables;
    setTables((list) => list.map((t) => (t.id === id ? { ...t, manualStatus } : t)));
    const res = await fetch(`/api/admin/tables/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ manualStatus }),
    });
    if (res.ok) {
      flash(`Table set to ${manualStatus}.`);
    } else {
      setTables(prev);
      flash("Could not update table.");
    }
  }

  async function toggleDishAvailability(item: AdminMenuItem) {
    const nextAvailable = !item.isAvailable;
    setMenuItems((list) => list.map((m) => (m.id === item.id ? { ...m, isAvailable: nextAvailable } : m)));
    const res = await fetch(`/api/admin/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: nextAvailable }),
    });
    if (res.ok) {
      flash(`${item.name} marked ${nextAvailable ? "Available" : "Sold Out"}.`);
    } else {
      setMenuItems((list) => list.map((m) => (m.id === item.id ? { ...m, isAvailable: item.isAvailable } : m)));
      flash("Could not update dish status.");
    }
  }

  async function createCustomCategory(): Promise<number | null> {
    const trimmedName = customCatName.trim();
    if (trimmedName.length < 2) {
      flash("Enter a custom category name (at least 2 characters).");
      return null;
    }
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: trimmedName,
        marathiName: customCatMarathi.trim(),
      }),
    });
    const d = (await res.json()) as { id?: number; name?: string; error?: string };
    if (!res.ok || !d.id) {
      flash(d.error ?? "Could not add custom category.");
      return null;
    }
    const createdId = d.id;
    const createdName = d.name ?? trimmedName;
    setCategories((prev) =>
      prev.some((c) => c.id === createdId) ? prev : [...prev, { id: createdId, name: createdName }]
    );
    setNewDishCat(String(createdId));
    setCustomCatName("");
    setCustomCatMarathi("");
    flash(`Added category "${createdName}"!`);
    return createdId;
  }

  async function addDish(e: React.FormEvent) {
    e.preventDefault();
    if (!newDishName.trim() || !newDishCat) return;
    let categoryId = Number(newDishCat);
    if (newDishCat === CUSTOM_OPTION) {
      const createdId = await createCustomCategory();
      if (!createdId) return;
      categoryId = createdId;
    }
    const res = await fetch("/api/admin/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId,
        name: newDishName.trim(),
        priceInr: Number(newDishPrice),
        dietType: newDishDiet,
      }),
    });
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.ok) {
      setNewDishName("");
      flash("New dish added to live menu.");
      void refreshMenu();
    } else {
      flash(d.error ?? "Failed to add dish.");
    }
  }

  async function updateDishPrice(item: AdminMenuItem, nextPrice: number) {
    if (!Number.isFinite(nextPrice) || nextPrice < 10) return;
    const rounded = Math.round(nextPrice);
    setMenuItems((list) => list.map((m) => (m.id === item.id ? { ...m, priceInr: rounded } : m)));
    const res = await fetch(`/api/admin/menu/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceInr: rounded }),
    });
    if (res.ok) {
      flash(`Updated price for ${item.name}.`);
    } else {
      setMenuItems((list) => list.map((m) => (m.id === item.id ? { ...m, priceInr: item.priceInr } : m)));
      flash("Could not update price.");
    }
  }

  async function deleteDish(item: AdminMenuItem) {
    const prev = menuItems;
    setMenuItems((list) => list.filter((m) => m.id !== item.id));
    const res = await fetch(`/api/admin/menu/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      flash(`Removed ${item.name}.`);
    } else {
      setMenuItems(prev);
      flash("Could not delete dish.");
    }
  }

  async function addTable(e: React.FormEvent) {
    e.preventDefault();
    const resolvedZone = newTableZone === CUSTOM_OPTION ? customTableZone.trim() : newTableZone;
    if (resolvedZone.length < 2) {
      flash("Enter a custom zone name (at least 2 characters).");
      return;
    }
    const res = await fetch("/api/admin/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newTableCode.trim().toUpperCase(),
        label: newTableLabel.trim(),
        zone: resolvedZone,
        capacity: Number(newTableCap),
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      setNewTableCode("");
      setNewTableLabel("");
      setNewTableZone(resolvedZone);
      setCustomTableZone("");
      flash("New table added to live floor map!");
      void refreshTables();
    } else {
      flash(d.error ?? "Failed to add table.");
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ownerName: settings.ownerName,
        phoneDisplay: settings.phoneDisplay,
        phoneTel: settings.phoneTel,
        whatsappNumber: settings.whatsappNumber,
        addressLine1: settings.addressLine1,
        addressLine2: settings.addressLine2,
        hoursDisplay: settings.hoursDisplay,
        homeDeliveryNote: settings.homeDeliveryNote,
        logoUrl: settings.logoUrl,
        googleMapsUrl: settings.googleMapsUrl,
        googleReviewUrl: settings.googleReviewUrl,
        isSamplePricing: settings.isSamplePricing,
        maxAdvanceHours: Number(settings.maxAdvanceHours),
        slotDurationMin: Number(settings.slotDurationMin),
        gracePeriodMin: Number(settings.gracePeriodMin),
      }),
    });
    if (res.ok) flash("Settings saved live!");
    else flash("Check settings values (e.g. digits-only WhatsApp number).");
  }

  async function changeEmail(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/auth/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newEmail, currentPassword: emailPw }),
    });
    const d = (await res.json()) as { email?: string; error?: string };
    if (res.ok && d.email) {
      setCurrentEmail(d.email);
      setNewEmail("");
      setEmailPw("");
      flash(`Login email updated to ${d.email}!`);
      router.refresh();
    } else {
      flash(d.error ?? "Email update failed.");
    }
  }

  async function saveInviteCode(useCustom: boolean) {
    setInviteBusy(true);
    try {
      const payload = useCustom ? { customCode: customInviteCode.trim() } : {};
      const res = await fetch("/api/admin/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = (await res.json()) as {
        code?: string;
        isActive?: boolean;
        updatedAt?: string | null;
        error?: string;
      };
      if (res.ok && d.code) {
        setInviteActive(true);
        setInviteUpdatedAt(d.updatedAt ?? null);
        setGeneratedInviteCode(d.code);
        setCustomInviteCode("");
        flash("New staff invite code is ready! Copy and share it with your staff.");
      } else {
        flash(d.error ?? "Could not update invite code.");
      }
    } finally {
      setInviteBusy(false);
    }
  }

  async function disableInviteCode() {
    setInviteBusy(true);
    try {
      const res = await fetch("/api/admin/invite", { method: "DELETE" });
      if (res.ok) {
        setInviteActive(false);
        setInviteUpdatedAt(null);
        setGeneratedInviteCode(null);
        flash("Staff signup closed.");
      } else {
        flash("Could not disable invite code.");
      }
    } finally {
      setInviteBusy(false);
    }
  }

  async function copyInviteCode() {
    if (!generatedInviteCode) return;
    try {
      await navigator.clipboard.writeText(generatedInviteCode);
      flash("Invite code copied!");
    } catch {
      flash("Please select and copy the code manually.");
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      setCurPw("");
      setNewPw("");
      flash("Admin password updated securely!");
    } else {
      flash(d.error ?? "Password update failed.");
    }
  }

  async function logout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-brass-light/20 bg-espresso text-ivory">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brass-light">
              Hotel Jatra Management Console
            </p>
            <h1 className="font-display text-2xl font-bold text-white">Welcome, {staffName}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/api/admin/export"
              className="inline-flex items-center gap-1.5 rounded-full bg-brass-light px-4 py-2 text-xs font-bold text-espresso hover:bg-[#f2ca7d]"
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel (CSV)
            </a>
            <Link
              href="/"
              className="rounded-full border border-brass-light/50 px-4 py-2 text-xs font-bold text-brass-light hover:bg-brass-light hover:text-espresso"
            >
              View Website
            </Link>
            <Link
              href="/book"
              className="rounded-full border border-ivory/25 px-4 py-2 text-xs font-bold hover:border-brass-light hover:text-brass-light"
            >
              View Public Floor Map
            </Link>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 px-4 py-2 text-xs font-bold hover:border-brass-light"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full bg-crimson px-4 py-2 text-xs font-bold text-white hover:bg-crimson-hover"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {toast && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900"
          >
            {toast}
          </div>
        )}

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-border-warm bg-card p-4">
            <div className="text-2xl font-extrabold tabular-nums text-ink">{reservations.length}</div>
            <div className="text-xs font-bold text-ink-muted">Recent Bookings</div>
          </div>
          <div className="rounded-2xl border border-border-warm bg-card p-4">
            <div className="text-2xl font-extrabold tabular-nums text-emerald-700">
              {reservations.filter((r) => r.status === "CONFIRMED" || r.status === "SEATED").length}
            </div>
            <div className="text-xs font-bold text-ink-muted">Confirmed / Seated</div>
          </div>
          <div className="rounded-2xl border border-border-warm bg-card p-4">
            <div className="text-2xl font-extrabold tabular-nums text-amber-700">
              {reservations.filter((r) => r.status === "PENDING").length}
            </div>
            <div className="text-xs font-bold text-ink-muted">Pending Approval</div>
          </div>
          <div className="rounded-2xl border border-border-warm bg-card p-4">
            <div className="text-2xl font-extrabold tabular-nums text-crimson">
              {reservations
                .filter((r) => r.status !== "CANCELLED" && r.status !== "NO_SHOW")
                .reduce((s, r) => s + r.partySize, 0)}
            </div>
            <div className="text-xs font-bold text-ink-muted">Expected Guests</div>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2" role="tablist">
          {[
            { id: "bookings", label: "Live Bookings", icon: LayoutGrid },
            { id: "tables", label: "Tables & Holds", icon: LayoutGrid },
            { id: "menu", label: "Menu & Sold Out", icon: Utensils },
            { id: "rooms", label: "Rooms & Lodging", icon: BedDouble },
            { id: "gallery", label: "Gallery & Videos", icon: ImageIcon },
            { id: "settings", label: "Owner & 24h Rules", icon: Settings },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id as TabId)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold transition ${
                tab === t.id
                  ? "border-espresso bg-espresso text-brass-light"
                  : "border-border-warm bg-card text-ink-muted hover:border-crimson"
              }`}
            >
              <t.icon className="h-4 w-4" aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Bookings Tab */}
        {tab === "bookings" && (
          <div className="space-y-4">
            {reservations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-warm bg-card p-10 text-center text-sm text-ink-muted">
                No active bookings in the last 12 hours yet. Live guest bookings appear here immediately.
              </div>
            ) : (
              reservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border-warm bg-card p-5 shadow-sm lg:flex-row lg:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-bold text-ink">{r.refCode}</span>
                      <span className="rounded-full bg-brass-soft px-2.5 py-0.5 text-xs font-extrabold text-[#6d4506]">
                        {r.table.code} · {r.table.zone}
                      </span>
                      <span className="rounded-full bg-espresso px-2.5 py-0.5 text-xs font-bold text-brass-light">
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink">
                      {r.guestName} · +91 {r.guestPhone} · {r.partySize} guests
                    </p>
                    <p className="text-xs text-ink-muted">
                      {new Date(r.startAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                      {r.notes ? ` · Note: ${r.notes}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, "CONFIRMED")}
                      className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, "SEATED")}
                      className="rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      Seat Family
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, "COMPLETED")}
                      className="rounded-full border border-border-warm px-3.5 py-1.5 text-xs font-bold"
                    >
                      Complete / Free
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, "CANCELLED")}
                      className="rounded-full border border-red-300 px-3.5 py-1.5 text-xs font-bold text-red-700"
                    >
                      Cancel
                    </button>
                    <a
                      href={buildWhatsAppUrl(
                        `91${r.guestPhone}`,
                        `Namaskar ${r.guestName}! Regarding your Hotel Jatra table booking ${r.refCode} (Table ${r.table.code}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-whatsapp px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Reply
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tables Tab */}
        {tab === "tables" && (
          <div className="space-y-6">
            <form onSubmit={addTable} className="grid gap-3 rounded-2xl border border-border-warm bg-card p-5 sm:grid-cols-5">
              <input
                required
                placeholder="Code (e.g. FH-6)"
                value={newTableCode}
                onChange={(e) => setNewTableCode(e.target.value)}
                className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
              />
              <input
                required
                placeholder="Label (Family Table 6)"
                value={newTableLabel}
                onChange={(e) => setNewTableLabel(e.target.value)}
                className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
              />
              <select
                aria-label="Table zone"
                value={newTableZone}
                onChange={(e) => setNewTableZone(e.target.value)}
                className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
              >
                {Array.from(
                  new Set([
                    ...DEFAULT_TABLE_ZONES,
                    ...tables.map((t) => t.zone).filter(Boolean),
                    ...(newTableZone !== CUSTOM_OPTION && newTableZone ? [newTableZone] : []),
                  ])
                ).map((zone) => (
                  <option key={zone} value={zone}>{zone}</option>
                ))}
                <option value={CUSTOM_OPTION}>+ Add Custom Zone…</option>
              </select>
              <input
                required
                type="number"
                min={2}
                max={24}
                value={newTableCap}
                onChange={(e) => setNewTableCap(e.target.value)}
                className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
              />
              <button type="submit" className="min-h-10 rounded-xl bg-crimson px-4 text-xs font-bold text-white">
                Add Table
              </button>
              {newTableZone === CUSTOM_OPTION && (
                <div className="sm:col-span-5">
                  <input
                    required
                    minLength={2}
                    maxLength={40}
                    aria-label="Custom table zone name"
                    placeholder="Enter new zone name (e.g. Rooftop, Terrace, VIP Cabin)"
                    value={customTableZone}
                    onChange={(e) => setCustomTableZone(e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-crimson/50 bg-ivory px-3 text-sm"
                  />
                </div>
              )}
            </form>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tables.map((t) => (
                <div key={t.id} className="rounded-2xl border border-border-warm bg-card p-4 shadow-sm sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xl font-bold">{t.code}</span>
                    <span className="text-xs font-bold text-ink-muted">{t.capacity} seats</span>
                  </div>
                  <p className="text-sm font-semibold">{t.label} · {t.zone}</p>
                  <p className="mt-1 text-xs font-bold text-crimson">Status: {t.manualStatus}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(["OPEN", "CLEANING", "HOLD"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => updateTableStatus(t.id, s)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          t.manualStatus === s
                            ? "bg-espresso text-brass-light"
                            : "border border-border-warm text-ink-muted"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Menu Tab */}
        {tab === "menu" && (
          <div className="space-y-6">
            <form onSubmit={addDish} className="grid gap-3 rounded-2xl border border-border-warm bg-card p-5 sm:grid-cols-5">
              <input
                required
                placeholder="New dish name"
                value={newDishName}
                onChange={(e) => setNewDishName(e.target.value)}
                className="min-h-10 rounded-xl border border-border-warm px-3 text-sm sm:col-span-2"
              />
              <input
                required
                type="number"
                min={10}
                value={newDishPrice}
                onChange={(e) => setNewDishPrice(e.target.value)}
                className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
              />
              <select
                aria-label="Menu category"
                value={newDishCat}
                onChange={(e) => setNewDishCat(e.target.value)}
                className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
                <option value={CUSTOM_OPTION}>+ Add Custom Category…</option>
              </select>
              <div className="flex gap-2">
                <select
                  aria-label="Diet type"
                  value={newDishDiet}
                  onChange={(e) => setNewDishDiet(e.target.value as "veg" | "nonveg")}
                  className="min-h-10 rounded-xl border border-border-warm px-2 text-sm"
                >
                  <option value="veg">Veg</option>
                  <option value="nonveg">Non-Veg</option>
                </select>
                <button type="submit" className="min-h-10 flex-1 rounded-xl bg-crimson px-3 text-xs font-bold text-white">
                  Add
                </button>
              </div>
              {newDishCat === CUSTOM_OPTION && (
                <div className="grid gap-2 border-t border-dashed border-border-warm pt-3 sm:col-span-5 sm:grid-cols-3">
                  <input
                    required
                    minLength={2}
                    maxLength={60}
                    aria-label="Custom category English name"
                    placeholder="New category name (e.g. Chinese, Ice Cream)"
                    value={customCatName}
                    onChange={(e) => setCustomCatName(e.target.value)}
                    className="min-h-10 rounded-xl border border-crimson/50 bg-ivory px-3 text-sm"
                  />
                  <input
                    maxLength={60}
                    aria-label="Custom category Marathi name"
                    placeholder="मराठी नाव (optional)"
                    value={customCatMarathi}
                    onChange={(e) => setCustomCatMarathi(e.target.value)}
                    className="min-h-10 rounded-xl border border-border-warm bg-ivory px-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void createCustomCategory()}
                    className="min-h-10 rounded-xl bg-espresso px-4 text-xs font-bold text-brass-light"
                  >
                    Save Category
                  </button>
                </div>
              )}
            </form>

            {(() => {
              const q = menuSearch.trim().toLowerCase();
              const filtered = menuItems.filter((m) => {
                if (menuCatFilter !== "all" && String(m.category.id) !== menuCatFilter) return false;
                if (menuStatusFilter === "veg" && m.dietType !== "veg") return false;
                if (menuStatusFilter === "nonveg" && m.dietType !== "nonveg") return false;
                if (menuStatusFilter === "available" && !m.isAvailable) return false;
                if (menuStatusFilter === "soldout" && m.isAvailable) return false;
                if (q) {
                  const hay = `${m.name} ${m.marathiName} ${m.category.name}`.toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              });

              const grouped = new Map<number, { id: number; name: string; items: AdminMenuItem[] }>();
              for (const c of categories) {
                grouped.set(c.id, { id: c.id, name: c.name, items: [] });
              }
              for (const item of filtered) {
                const existing = grouped.get(item.category.id);
                if (existing) existing.items.push(item);
                else grouped.set(item.category.id, { id: item.category.id, name: item.category.name, items: [item] });
              }
              const groups = Array.from(grouped.values()).filter((g) => g.items.length > 0);
              const soldOutCount = menuItems.filter((m) => !m.isAvailable).length;
              const allCollapsed = groups.length > 0 && groups.every((g) => Boolean(collapsedCats[g.id]));

              return (
                <div className="space-y-4">
                  {/* Search & Filter Toolbar */}
                  <div className="space-y-3 rounded-2xl border border-border-warm bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="relative min-w-[220px] flex-1">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={menuSearch}
                          onChange={(e) => setMenuSearch(e.target.value)}
                          placeholder="Search dish name (English किंवा मराठी)..."
                          aria-label="Search menu items"
                          className="min-h-10 w-full rounded-xl border border-border-warm bg-ivory pr-9 pl-9 text-sm focus:border-crimson focus:outline-none"
                        />
                        {menuSearch && (
                          <button
                            type="button"
                            onClick={() => setMenuSearch("")}
                            aria-label="Clear search"
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-ink-muted hover:text-ink"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-ink-muted tabular-nums">
                        <span>
                          Showing <strong className="text-ink">{filtered.length}</strong> / {menuItems.length}
                        </span>
                        {soldOutCount > 0 && (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-red-800">
                            {soldOutCount} Sold Out
                          </span>
                        )}
                        {groups.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next: Record<number, boolean> = {};
                              if (!allCollapsed) {
                                for (const g of groups) next[g.id] = true;
                              }
                              setCollapsedCats(next);
                            }}
                            className="rounded-full border border-border-warm bg-ivory px-3 py-1 text-[11px] font-bold text-ink hover:border-crimson"
                          >
                            {allCollapsed ? "Expand All" : "Collapse All"}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Diet & Status Quick Filters */}
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "all", label: "All Status" },
                          { id: "veg", label: "Veg" },
                          { id: "nonveg", label: "Non-Veg" },
                          { id: "available", label: "Available" },
                          { id: "soldout", label: `Sold Out (${soldOutCount})` },
                        ] as const
                      ).map((pill) => (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => setMenuStatusFilter(pill.id)}
                          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                            menuStatusFilter === pill.id
                              ? "bg-crimson text-white"
                              : "border border-border-warm bg-ivory text-ink-muted hover:border-crimson hover:text-ink"
                          }`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap" role="group" aria-label="Filter by menu category">
                      <button
                        type="button"
                        onClick={() => setMenuCatFilter("all")}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                          menuCatFilter === "all"
                            ? "bg-espresso text-brass-light"
                            : "border border-border-warm bg-ivory text-ink-muted hover:border-espresso"
                        }`}
                      >
                        All Categories ({menuItems.length})
                      </button>
                      {categories.map((c) => {
                        const count = menuItems.filter((m) => m.category.id === c.id).length;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setMenuCatFilter(String(c.id))}
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                              menuCatFilter === String(c.id)
                                ? "bg-espresso text-brass-light"
                                : "border border-border-warm bg-ivory text-ink-muted hover:border-espresso"
                            }`}
                          >
                            {c.name} ({count})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Categorized Collapsible Sections */}
                  {groups.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border-warm bg-card p-10 text-center text-sm text-ink-muted">
                      No dishes match your search or filters.{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuSearch("");
                          setMenuCatFilter("all");
                          setMenuStatusFilter("all");
                        }}
                        className="font-bold text-crimson underline"
                      >
                        Reset filters
                      </button>
                    </div>
                  ) : (
                    groups.map((group) => {
                      const isCollapsed = !q && menuCatFilter === "all" && Boolean(collapsedCats[group.id]);
                      const groupSoldOut = group.items.filter((i) => !i.isAvailable).length;
                      return (
                        <section
                          key={group.id}
                          className="overflow-hidden rounded-2xl border border-border-warm bg-card shadow-sm"
                        >
                          <button
                            type="button"
                            aria-expanded={!isCollapsed}
                            onClick={() =>
                              setCollapsedCats((prev) => ({ ...prev, [group.id]: !isCollapsed }))
                            }
                            className="flex w-full items-center justify-between gap-3 bg-sand/75 px-4 py-3 text-left transition hover:bg-sand"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-lg font-bold text-ink">{group.name}</h3>
                              <span className="rounded-full bg-espresso/10 px-2.5 py-0.5 text-[11px] font-bold text-ink tabular-nums">
                                {group.items.length} {group.items.length === 1 ? "item" : "items"}
                              </span>
                              {groupSoldOut > 0 && (
                                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-800">
                                  {groupSoldOut} sold out
                                </span>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-muted">
                              {isCollapsed ? "Show" : "Hide"}
                              {isCollapsed ? (
                                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                              )}
                            </span>
                          </button>

                          {!isCollapsed && (
                            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                              {group.items.map((m) => (
                                <div
                                  key={m.id}
                                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition ${
                                    m.isAvailable
                                      ? "border-border-warm bg-ivory/60"
                                      : "border-red-300 bg-red-50/55"
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          title={m.dietType === "veg" ? "Veg" : "Non-Veg"}
                                          className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border ${
                                            m.dietType === "veg" ? "border-emerald-700" : "border-red-700"
                                          }`}
                                        >
                                          <span
                                            className={`h-1.5 w-1.5 rounded-full ${
                                              m.dietType === "veg" ? "bg-emerald-700" : "bg-red-700"
                                            }`}
                                          />
                                        </span>
                                        <span className="truncate text-sm font-bold text-ink">{m.name}</span>
                                      </div>
                                      {m.marathiName && (
                                        <div className="mt-0.5 font-marathi text-xs text-crimson">
                                          {m.marathiName}
                                        </div>
                                      )}
                                    </div>
                                    <span className="shrink-0 text-sm font-extrabold tabular-nums text-ink">
                                      {formatINR(m.priceInr)}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const raw = window.prompt(`New price (INR) for ${m.name}:`, String(m.priceInr));
                                        if (raw !== null) void updateDishPrice(m, Number(raw));
                                      }}
                                      className="rounded-full border border-border-warm bg-white px-3 py-1 text-xs font-bold text-ink hover:border-brass"
                                    >
                                      Edit ₹
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => toggleDishAvailability(m)}
                                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                                        m.isAvailable ? "bg-emerald-100 text-emerald-800" : "bg-red-600 text-white"
                                      }`}
                                    >
                                      {m.isAvailable ? "Available" : "Sold Out"}
                                    </button>
                                    <HoldToConfirmButton
                                      onConfirm={() => void deleteDish(m)}
                                      label="Hold to Delete"
                                      holdingLabel="Keep holding..."
                                      className="rounded-full border border-red-200 bg-white px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </section>
                      );
                    })
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Rooms & Lodging Tab */}
        {tab === "rooms" && <AdminRoomsTab restaurantName="Hotel Jatra" flash={flash} />}

        {/* Gallery & Videos Tab */}
        {tab === "gallery" && <AdminGalleryTab flash={flash} />}

        {/* Settings Tab */}
        {tab === "settings" && (
          <form onSubmit={saveSettings} className="grid max-w-3xl gap-4 rounded-3xl border border-border-warm bg-card p-6 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold">Owner / Manager Name</label>
              <input
                value={settings.ownerName}
                onChange={(e) => setSettings({ ...settings, ownerName: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Display Phone</label>
              <input
                value={settings.phoneDisplay}
                onChange={(e) => setSettings({ ...settings, phoneDisplay: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">WhatsApp Digits (e.g. 918805567456)</label>
              <input
                value={settings.whatsappNumber}
                onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Logo Path / URL</label>
              <input
                value={settings.logoUrl}
                onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold">Home Delivery Note</label>
              <input
                value={settings.homeDeliveryNote}
                onChange={(e) => setSettings({ ...settings, homeDeliveryNote: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Address Line 1</label>
              <input
                value={settings.addressLine1}
                onChange={(e) => setSettings({ ...settings, addressLine1: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Address Line 2</label>
              <input
                value={settings.addressLine2}
                onChange={(e) => setSettings({ ...settings, addressLine2: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Opening Hours Display</label>
              <input
                value={settings.hoursDisplay}
                onChange={(e) => setSettings({ ...settings, hoursDisplay: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Google Review Link</label>
              <input
                value={settings.googleReviewUrl}
                onChange={(e) => setSettings({ ...settings, googleReviewUrl: e.target.value })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Max Advance Hours (2–72)</label>
              <input
                type="number"
                min={2}
                max={72}
                value={settings.maxAdvanceHours}
                onChange={(e) => setSettings({ ...settings, maxAdvanceHours: Number(e.target.value) })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Default Table Slot (30–1440 Min)</label>
              <input
                type="number"
                min={30}
                max={1440}
                value={settings.slotDurationMin}
                onChange={(e) => setSettings({ ...settings, slotDurationMin: Number(e.target.value) })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Auto-Release Grace Period (Min)</label>
              <input
                type="number"
                min={10}
                max={60}
                value={settings.gracePeriodMin}
                onChange={(e) => setSettings({ ...settings, gracePeriodMin: Number(e.target.value) })}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div className="flex items-end">
              <label className="inline-flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={settings.isSamplePricing}
                  onChange={(e) => setSettings({ ...settings, isSamplePricing: e.target.checked })}
                  className="h-4 w-4 accent-crimson"
                />
                Show Sample Price Notice
              </label>
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="min-h-11 rounded-full bg-espresso px-7 text-sm font-bold text-brass-light"
              >
                Save Live Settings
              </button>
            </div>
          </form>
        )}

        {tab === "settings" && (
          <form onSubmit={changeEmail} className="mt-6 grid max-w-3xl gap-4 rounded-3xl border border-border-warm bg-card p-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <h2 className="font-display text-xl font-bold text-ink">Change Login Email</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Current login email: <strong className="text-ink">{currentEmail}</strong>
              </p>
            </div>
            <div>
              <label htmlFor="adminNewEmail" className="block text-xs font-bold">New Email Address</label>
              <input
                id="adminNewEmail"
                type="email"
                required
                autoComplete="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="owner@hoteljatra.in"
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adminEmailPw" className="block text-xs font-bold">Current Password</label>
              <PasswordInput
                id="adminEmailPw"
                required
                autoComplete="current-password"
                value={emailPw}
                onChange={(e) => setEmailPw(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="min-h-10 rounded-full bg-espresso px-6 text-xs font-bold text-brass-light">
                Update Email
              </button>
            </div>
          </form>
        )}

        {tab === "settings" && staffRole === "OWNER" && (
          <div className="mt-6 max-w-3xl space-y-4 rounded-3xl border border-border-warm bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">Staff Invite Code</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Share this secret code only with trusted staff so they can create an account. Customers never need an account.
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  inviteActive
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {inviteActive ? "Signup Open" : "Signup Closed"}
              </span>
            </div>

            {inviteUpdatedAt && (
              <p className="text-[11px] text-ink-muted">
                Last updated: {new Date(inviteUpdatedAt).toLocaleString("en-IN")}
              </p>
            )}

            {generatedInviteCode && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brass bg-brass-soft/60 p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-crimson">
                    Shown once — copy &amp; send now
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold tracking-wider text-ink select-all">
                    {generatedInviteCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void copyInviteCode()}
                  className="min-h-9 rounded-full bg-espresso px-4 text-xs font-bold text-brass-light"
                >
                  Copy Code
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={inviteBusy}
                onClick={() => void saveInviteCode(false)}
                className="min-h-10 rounded-full bg-espresso px-5 text-xs font-bold text-brass-light disabled:opacity-60"
              >
                {inviteActive ? "Generate New Code" : "Enable & Generate Code"}
              </button>
              {inviteActive && (
                <button
                  type="button"
                  disabled={inviteBusy}
                  onClick={() => void disableInviteCode()}
                  className="min-h-10 rounded-full border border-crimson px-5 text-xs font-bold text-crimson hover:bg-crimson hover:text-white disabled:opacity-60"
                >
                  Disable Signup
                </button>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void saveInviteCode(true);
              }}
              className="flex flex-wrap items-end gap-2 border-t border-dashed border-border-warm pt-4"
            >
              <div className="min-w-[200px] flex-1">
                <label htmlFor="customInviteCode" className="block text-xs font-bold">
                  Or Set Your Own Code (6+ chars)
                </label>
                <input
                  id="customInviteCode"
                  minLength={6}
                  required
                  value={customInviteCode}
                  onChange={(e) => setCustomInviteCode(e.target.value)}
                  placeholder="e.g. Jatra2027"
                  className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={inviteBusy}
                className="min-h-10 rounded-full bg-crimson px-5 text-xs font-bold text-white disabled:opacity-60"
              >
                Save Custom Code
              </button>
            </form>
          </div>
        )}

        {tab === "settings" && (
          <form onSubmit={changePassword} className="mt-6 grid max-w-3xl gap-4 rounded-3xl border border-border-warm bg-card p-6 sm:grid-cols-2">
            <h2 className="font-display text-xl font-bold text-ink sm:col-span-2">Change Admin Password</h2>
            <div>
              <label htmlFor="adminCurPw" className="block text-xs font-bold">Current Password</label>
              <PasswordInput
                id="adminCurPw"
                required
                autoComplete="current-password"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adminNewPw" className="block text-xs font-bold">New Password (8+ chars)</label>
              <PasswordInput
                id="adminNewPw"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-border-warm px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="min-h-10 rounded-full bg-crimson px-6 text-xs font-bold text-white">
                Update Password
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
