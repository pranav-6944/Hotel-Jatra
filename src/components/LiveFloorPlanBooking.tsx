"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Info,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import type { LiveTableStatus } from "@/lib/booking-rules";
import { ButtonToProgress, SkeletonGrid } from "./MotionPrimitives";

interface FloorTable {
  id: number;
  code: string;
  label: string;
  zone: string;
  capacity: number;
  liveStatus: LiveTableStatus;
  nextBooking?: { startAt: string; endAt: string } | null;
}

interface AvailabilityPayload {
  settings: {
    maxAdvanceHours: number;
    slotDurationMin: number;
    gracePeriodMin: number;
  };
  windowStart: string;
  windowEnd: string;
  summary: {
    total: number;
    empty: number;
    reserved: number;
    seated: number;
    hold: number;
  };
  tables: FloorTable[];
}

interface BookingResult {
  refCode: string;
  managePath: string;
  whatsappUrl: string;
  reservation: {
    refCode: string;
    status: string;
    guestName: string;
    partySize: number;
    startAt: string;
    endAt: string;
    table: { code: string; label: string; zone: string; capacity: number };
  };
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function roundNextQuarter(date: Date): Date {
  const d = new Date(date);
  d.setSeconds(0, 0);
  const mins = Math.ceil(d.getMinutes() / 15) * 15;
  d.setMinutes(mins);
  return d;
}

const STATUS_STYLE: Record<LiveTableStatus, { box: string; badge: string; label: string }> = {
  EMPTY: {
    box: "border-emerald-500/70 bg-emerald-50/90 hover:-translate-y-1 hover:border-emerald-600 hover:shadow-md cursor-pointer",
    badge: "bg-emerald-600 text-white",
    label: "Empty · Click to Book",
  },
  RESERVED: {
    box: "border-crimson/40 bg-red-50/80 opacity-85 cursor-not-allowed",
    badge: "bg-crimson text-white",
    label: "Reserved",
  },
  SEATED: {
    box: "border-amber-500/50 bg-amber-50/85 opacity-90 cursor-not-allowed",
    badge: "bg-amber-600 text-white",
    label: "Dining Now",
  },
  HOLD: {
    box: "border-slate-300 bg-slate-100 opacity-75 cursor-not-allowed",
    badge: "bg-slate-600 text-white",
    label: "On Hold",
  },
  CLEANING: {
    box: "border-slate-300 bg-slate-100 opacity-80 cursor-not-allowed",
    badge: "bg-slate-600 text-white",
    label: "Cleaning",
  },
};

export function LiveFloorPlanBooking({ initialData }: { initialData: AvailabilityPayload }) {
  const [floor, setFloor] = useState<AvailabilityPayload>(initialData);
  const [slotInput, setSlotInput] = useState<string>(() => toLocalDateTimeInput(roundNextQuarter(new Date())));
  const [durationMin, setDurationMin] = useState<number>(initialData.settings.slotDurationMin || 90);
  const [loading, setLoading] = useState(false);
  const [selectedTable, setSelectedTable] = useState<FloorTable | null>(null);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [partySize, setPartySize] = useState(4);
  const [kidsMildOption, setKidsMildOption] = useState(false);
  const [celebrationSetup, setCelebrationSetup] = useState(false);
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [bookingResult, setBookingResult] = useState<BookingResult | null>(null);

  const maxDateTime = useMemo(() => {
    const d = new Date(Date.now() + floor.settings.maxAdvanceHours * 60 * 60_000);
    return toLocalDateTimeInput(d);
  }, [floor.settings.maxAdvanceHours]);

  const minDateTime = useMemo(() => toLocalDateTimeInput(new Date()), []);

  const fetchFloor = useCallback(async (isoInput: string, dur: number = durationMin) => {
    setLoading(true);
    try {
      const targetDate = new Date(isoInput);
      const params = new URLSearchParams();
      if (!Number.isNaN(targetDate.getTime())) params.set("startAt", targetDate.toISOString());
      params.set("durationMin", String(dur));
      const res = await fetch(`/api/availability?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as AvailabilityPayload;
        setFloor(data);
        setSelectedTable((prev) => {
          if (!prev) return null;
          const fresh = data.tables.find((t) => t.id === prev.id);
          return fresh && fresh.liveStatus === "EMPTY" ? fresh : null;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [durationMin]);

  useEffect(() => {
    void fetchFloor(slotInput, durationMin);
    const id = window.setInterval(() => void fetchFloor(slotInput, durationMin), 20_000);
    return () => window.clearInterval(id);
  }, [slotInput, durationMin, fetchFloor]);

  const zones = useMemo(() => {
    const grouped = new Map<string, FloorTable[]>();
    for (const t of floor.tables) {
      const list = grouped.get(t.zone) ?? [];
      list.push(t);
      grouped.set(t.zone, list);
    }
    return Array.from(grouped.entries());
  }, [floor.tables]);

  function applyQuickOffset(minutesAhead: number) {
    const next = roundNextQuarter(new Date(Date.now() + minutesAhead * 60_000));
    setSlotInput(toLocalDateTimeInput(next));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTable) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId: selectedTable.id,
          guestName,
          guestPhone,
          partySize,
          startAt: new Date(slotInput).toISOString(),
          durationMin,
          kidsMildOption,
          celebrationSetup,
          notes,
          website,
        }),
      });
      const data = (await res.json()) as BookingResult & { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Booking failed. Please check details.");
        if (res.status === 409) void fetchFloor(slotInput);
        return;
      }
      setBookingResult(data);
      setSelectedTable(null);
      setGuestName("");
      setGuestPhone("");
      setNotes("");
      void fetchFloor(slotInput);
    } catch {
      setErrorMsg("Network error. Please try again or call Hotel Jatra directly.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* 24-Hour Policy Banner & Live Controls */}
      <div className="rounded-3xl border border-border-warm bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-brass-soft px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#6d4506]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Live Auto-Updated · Max {floor.settings.maxAdvanceHours}-Hour Window
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink">
              Choose Time &amp; Tap Any Green Table
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              No login needed! Max 1 active booking per mobile number within 24 hours · {floor.settings.slotDurationMin}-min dining slot · Unclaimed tables auto-release after {floor.settings.gracePeriodMin} min.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="slotPicker" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
                Arrival Date &amp; Time (Next {floor.settings.maxAdvanceHours}h)
              </label>
              <input
                id="slotPicker"
                type="datetime-local"
                min={minDateTime}
                max={maxDateTime}
                value={slotInput}
                onChange={(e) => setSlotInput(e.target.value)}
                className="mt-1 min-h-11 rounded-xl border border-border-warm bg-white px-3 text-sm font-semibold text-ink focus:border-crimson focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => void fetchFloor(slotInput)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-warm bg-ivory px-4 text-sm font-bold text-ink transition hover:border-crimson hover:text-crimson"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { label: "Right Now", mins: 0 },
            { label: "+1 Hour", mins: 60 },
            { label: "+3 Hours", mins: 180 },
            { label: "+6 Hours", mins: 360 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyQuickOffset(preset.mins)}
              className="rounded-full border border-border-warm bg-ivory px-3.5 py-1.5 text-xs font-bold text-ink transition hover:border-crimson hover:text-crimson"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Summary Counters — single compact row on mobile */}
        <div className="mt-4 grid grid-cols-4 gap-1.5 border-t border-border-warm pt-3 sm:mt-5 sm:gap-3 sm:pt-4">
          <div className="rounded-xl bg-emerald-50 px-2 py-2 text-center text-emerald-900 sm:px-4 sm:py-3 sm:text-left">
            <div className="text-lg font-extrabold tabular-nums sm:text-2xl">{floor.summary.empty}</div>
            <div className="text-[10px] font-bold sm:text-xs">Empty</div>
          </div>
          <div className="rounded-xl bg-red-50 px-2 py-2 text-center text-red-900 sm:px-4 sm:py-3 sm:text-left">
            <div className="text-lg font-extrabold tabular-nums sm:text-2xl">{floor.summary.reserved}</div>
            <div className="text-[10px] font-bold sm:text-xs">Booked</div>
          </div>
          <div className="rounded-xl bg-amber-50 px-2 py-2 text-center text-amber-900 sm:px-4 sm:py-3 sm:text-left">
            <div className="text-lg font-extrabold tabular-nums sm:text-2xl">{floor.summary.seated}</div>
            <div className="text-[10px] font-bold sm:text-xs">Dining</div>
          </div>
          <div className="rounded-xl bg-slate-100 px-2 py-2 text-center text-slate-800 sm:px-4 sm:py-3 sm:text-left">
            <div className="text-lg font-extrabold tabular-nums sm:text-2xl">{floor.summary.hold}</div>
            <div className="text-[10px] font-bold sm:text-xs">Hold</div>
          </div>
        </div>
      </div>

      {/* Confirmation Banner */}
      <AnimatePresence>
        {bookingResult && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            className="rounded-3xl border-2 border-emerald-500/60 bg-emerald-50 p-6 text-emerald-950 shadow-md"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-2xl font-bold">
                    Table {bookingResult.reservation.table.code} Reserved!
                  </h3>
                  <p className="mt-1 text-sm">
                    Booking Ref: <strong className="tabular-nums">{bookingResult.refCode}</strong> · Guest:{" "}
                    <strong>{bookingResult.reservation.guestName}</strong> ({bookingResult.reservation.partySize} guests)
                  </p>
                  <p className="mt-1 text-xs text-emerald-800">
                    Save your private link below to check status or cancel anytime (no login required).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBookingResult(null)}
                aria-label="Dismiss confirmation"
                className="rounded-full p-1 text-emerald-800 hover:bg-emerald-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={bookingResult.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-bold text-white hover:bg-whatsapp-hover"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Confirm on WhatsApp
              </a>
              <Link
                href={bookingResult.managePath}
                className="inline-flex min-h-11 items-center rounded-full border border-emerald-700 px-5 text-sm font-bold text-emerald-900 hover:bg-emerald-100"
              >
                Open My Booking Status / Cancel Link
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Floor Map Zones with smooth skeleton handoff while refreshing */}
      <div className="space-y-6">
        {loading && floor.tables.length === 0 ? (
          <SkeletonGrid count={8} />
        ) : zones.map(([zoneName, zoneTables]) => (
          <div key={zoneName} className="rounded-3xl border border-border-warm bg-card p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-border-warm pb-3">
              <h3 className="font-display text-xl font-bold text-ink">{zoneName}</h3>
              <span className="text-xs font-bold text-ink-muted">
                {zoneTables.filter((t) => t.liveStatus === "EMPTY").length} / {zoneTables.length} empty
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {zoneTables.map((t) => {
                const st = STATUS_STYLE[t.liveStatus];
                const isSelected = selectedTable?.id === t.id;
                const disabled = t.liveStatus !== "EMPTY";
                return (
                  <motion.button
                    key={t.id}
                    type="button"
                    disabled={disabled}
                    whileTap={disabled ? undefined : { scale: 0.98 }}
                    onClick={() => {
                      setSelectedTable(t);
                      setPartySize(Math.min(4, t.capacity));
                      setErrorMsg("");
                    }}
                    className={`flex flex-col items-start justify-between rounded-2xl border-2 p-3 text-left transition sm:p-4 ${st.box} ${
                      isSelected ? "ring-4 ring-brass/40 border-brass!" : ""
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="font-display text-base font-bold text-ink sm:text-xl">{t.code}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold sm:px-2.5 sm:py-1 sm:text-[11px] ${st.badge}`}>
                        {t.liveStatus === "EMPTY" ? "Empty" : t.liveStatus === "RESERVED" ? "Booked" : t.liveStatus === "SEATED" ? "Dining" : "Hold"}
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-ink sm:mt-2 sm:text-sm line-clamp-1">{t.label}</div>
                    <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-ink-muted sm:mt-3 sm:text-xs">
                      <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                      {t.capacity} seats
                    </div>
                    {t.liveStatus === "EMPTY" && t.nextBooking && (
                      <div className="mt-1.5 rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        Reserved later:{" "}
                        {new Date(t.nextBooking.startAt).toLocaleTimeString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        –
                        {new Date(t.nextBooking.endAt).toLocaleTimeString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Zero-Login Booking Modal / Drawer */}
      <AnimatePresence>
        {selectedTable && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#140c08]/70 p-4 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="bookModalTitle"
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border-warm bg-card p-5 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-crimson">
                    Zero Login · Instant Lock
                  </span>
                  <h3 id="bookModalTitle" className="mt-0.5 font-display text-2xl font-bold text-ink">
                    Book {selectedTable.code} ({selectedTable.zone})
                  </h3>
                  <p className="text-xs font-semibold text-ink-muted">
                    Up to {selectedTable.capacity} guests · {floor.settings.slotDurationMin}-minute slot
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTable(null)}
                  aria-label="Close booking modal"
                  className="rounded-full p-2 text-ink-muted hover:bg-sand"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {/* Honeypot anti-spam field */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                {/* Day, Start Time & Duration Picker directly inside the modal */}
                <div className="space-y-2.5 rounded-2xl border border-brass/35 bg-brass-soft/35 p-3.5">
                  <div className="grid gap-2.5 sm:grid-cols-5">
                    <div className="sm:col-span-3">
                      <label htmlFor="modalSlotPicker" className="block text-xs font-bold text-ink">
                        Day &amp; Arrival Time *
                      </label>
                      <input
                        id="modalSlotPicker"
                        type="datetime-local"
                        required
                        min={minDateTime}
                        max={maxDateTime}
                        value={slotInput}
                        onChange={(e) => {
                          setSlotInput(e.target.value);
                          if (e.target.value) void fetchFloor(e.target.value, durationMin);
                        }}
                        className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm font-semibold text-ink focus:border-crimson focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="modalDuration" className="block text-xs font-bold text-ink">
                        Duration *
                      </label>
                      <select
                        id="modalDuration"
                        value={durationMin}
                        onChange={(e) => {
                          const d = Number(e.target.value);
                          setDurationMin(d);
                          void fetchFloor(slotInput, d);
                        }}
                        className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-2.5 text-sm font-semibold text-ink focus:border-crimson focus:outline-none"
                      >
                        <option value={30}>30 min</option>
                        <option value={60}>1 hour</option>
                        <option value={90}>1.5 hours</option>
                        <option value={120}>2 hours</option>
                        <option value={180}>3 hours</option>
                        <option value={240}>4 hours</option>
                        <option value={360}>6 hours</option>
                        <option value={480}>8 hours</option>
                        <option value={720}>12 hours</option>
                        <option value={1440}>24 hours</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-ink-muted">
                    <span>
                      {(() => {
                        const start = new Date(slotInput);
                        if (Number.isNaN(start.getTime())) return "Pick a valid arrival date & time.";
                        const end = new Date(start.getTime() + durationMin * 60_000);
                        const fmt = (d: Date) =>
                          d.toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          });
                        return `Slot: ${fmt(start)} → ${end.toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`;
                      })()}
                    </span>
                    <div className="flex gap-1">
                      {[
                        { label: "Now", mins: 0 },
                        { label: "+1h", mins: 60 },
                        { label: "+3h", mins: 180 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            const next = roundNextQuarter(new Date(Date.now() + p.mins * 60_000));
                            const val = toLocalDateTimeInput(next);
                            setSlotInput(val);
                            void fetchFloor(val, durationMin);
                          }}
                          className="rounded-full border border-border-warm bg-card px-2 py-0.5 text-[10px] font-bold text-ink hover:border-crimson"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="guestName" className="block text-xs font-bold text-ink">
                      Full Name *
                    </label>
                    <input
                      id="guestName"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g. Rohit Deshmukh"
                      className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm focus:border-crimson focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="guestPhone" className="block text-xs font-bold text-ink">
                      Mobile Number *
                    </label>
                    <input
                      id="guestPhone"
                      type="tel"
                      inputMode="numeric"
                      required
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="10-digit number"
                      className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm focus:border-crimson focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="partySize" className="block text-xs font-bold text-ink">
                    Party Size (Max {selectedTable.capacity})
                  </label>
                  <select
                    id="partySize"
                    value={partySize}
                    onChange={(e) => setPartySize(Number(e.target.value))}
                    className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm focus:border-crimson focus:outline-none"
                  >
                    {Array.from({ length: selectedTable.capacity }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-4 text-sm font-semibold text-ink">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={kidsMildOption}
                      onChange={(e) => setKidsMildOption(e.target.checked)}
                      className="h-4 w-4 accent-crimson"
                    />
                    Kids / Less Spicy
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={celebrationSetup}
                      onChange={(e) => setCelebrationSetup(e.target.checked)}
                      className="h-4 w-4 accent-crimson"
                    />
                    Birthday / Celebration
                  </label>
                </div>

                <div>
                  <label htmlFor="bookingNotes" className="block text-xs font-bold text-ink">
                    Special Notes (Optional)
                  </label>
                  <textarea
                    id="bookingNotes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Pre-order thali count, elders seating..."
                    className="mt-1 w-full rounded-xl border border-border-warm bg-white px-3 py-2 text-sm focus:border-crimson focus:outline-none"
                  />
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-ivory p-3 text-xs text-ink-muted">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                  <span>
                    Limit: 1 active booking per mobile number within 24 hours. Arrive within {floor.settings.gracePeriodMin} minutes of your slot or the table auto-releases.
                  </span>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-bold text-red-800"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-1">
                  <ButtonToProgress
                    busy={submitting}
                    idleLabel="Confirm Table Now (No Login)"
                    busyLabel="Locking Table..."
                    className="flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedTable(null)}
                    className="inline-flex min-h-11 items-center rounded-full border border-border-warm px-5 text-sm font-bold text-ink hover:bg-sand"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
