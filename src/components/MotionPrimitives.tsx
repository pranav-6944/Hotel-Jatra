"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Heart, Loader2, Search, X } from "lucide-react";

const SPRING_SNAPPY = { type: "spring" as const, stiffness: 420, damping: 30 };

/** 1. MagneticButton — subtle pointer-following CTA (desktop fine pointers only). */
export function MagneticButton({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 20 });
  const y = useSpring(my, { stiffness: 260, damping: 20 });

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    mx.set(Math.max(-8, Math.min(8, dx * 0.18)));
    my.set(Math.max(-6, Math.min(6, dy * 0.18)));
  }

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onPointerMove={onMove}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** 2. SearchExpand — compact pill that expands smoothly on focus or query. */
export function SearchExpand({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
}) {
  const [focused, setFocused] = useState(false);
  const expanded = focused || value.length > 0;

  return (
    <motion.div
      animate={{ width: expanded ? "min(100%, 300px)" : "min(100%, 190px)" }}
      transition={SPRING_SNAPPY}
      className="relative max-w-full"
    >
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
      <input
        id={id}
        type="search"
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-10 w-full rounded-full border border-border-warm bg-card pl-9 pr-8 text-sm transition-colors focus:border-crimson focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-ink-muted hover:text-crimson"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </motion.div>
  );
}

/** 3. ToggleSquash — tactile elastic pill switch (e.g. Veg Only toggle). */
export function ToggleSquash({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-bold transition-colors ${
        checked
          ? "border-veg bg-emerald-50 text-veg"
          : "border-border-warm bg-card text-ink-muted"
      }`}
    >
      <span
        className={`relative flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
          checked ? "bg-veg" : "bg-stone-300"
        }`}
      >
        <motion.span
          layout
          transition={SPRING_SNAPPY}
          whileTap={{ scaleX: 1.35, scaleY: 0.85 }}
          className={`h-4 w-4 rounded-full bg-white shadow ${checked ? "ml-auto" : "mr-auto"}`}
        />
      </span>
      {label}
    </button>
  );
}

/** 4. LiquidHeartButton — bouncy favorite toggle persisted in localStorage. */
export function LiquidHeartButton({
  dishId,
  name,
  active,
  onToggle,
}: {
  dishId: number;
  name: string;
  active: boolean;
  onToggle: (id: number) => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={() => onToggle(dishId)}
      aria-label={active ? `Remove ${name} from favorites` : `Save ${name} to favorites`}
      aria-pressed={active}
      whileTap={{ scale: 0.8 }}
      className="inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-red-50"
    >
      <motion.span
        animate={active ? { scale: [1, 1.38, 0.92, 1] } : { scale: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
        <Heart
          className={`h-4 w-4 transition-colors ${
            active ? "fill-crimson text-crimson" : "text-ink-muted/70"
          }`}
        />
      </motion.span>
    </motion.button>
  );
}

/** 5. HoldToConfirmButton — prevents accidental Cancel/Delete taps. */
export function HoldToConfirmButton({
  label,
  holdingLabel = "Keep holding...",
  durationMs = 1100,
  onConfirm,
  disabled = false,
  className = "",
}: {
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  function cancelHold() {
    setHolding(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function startHold() {
    if (disabled) return;
    setHolding(true);
    timerRef.current = window.setTimeout(() => {
      setHolding(false);
      timerRef.current = null;
      onConfirm();
    }, durationMs);
  }

  useEffect(() => cancelHold, []);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) startHold();
      }}
      onKeyUp={cancelHold}
      className={`relative overflow-hidden select-none ${className}`}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ scaleX: holding ? 1 : 0 }}
        transition={{ duration: holding ? durationMs / 1000 : 0.16, ease: "linear" }}
        className="pointer-events-none absolute inset-0 origin-left bg-red-600/20"
      />
      <span className="relative z-10">{holding ? holdingLabel : label}</span>
    </button>
  );
}

/** 6. ButtonToProgress — morphing animated progress bar on async submit. */
export function ButtonToProgress({
  busy,
  idleLabel,
  busyLabel,
  className = "",
}: {
  busy: boolean;
  idleLabel: string;
  busyLabel: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className={`relative overflow-hidden inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-crimson px-5 text-sm font-bold text-white transition hover:bg-crimson-hover disabled:opacity-90 ${className}`}
    >
      {busy && (
        <motion.span
          aria-hidden="true"
          initial={{ x: "-100%" }}
          animate={{ x: "100%" }}
          transition={{ repeat: Infinity, duration: 1.05, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-brass-light/35 to-transparent"
        />
      )}
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      <span className="relative z-10">{busy ? busyLabel : idleLabel}</span>
    </button>
  );
}

/** 7. VelocityTiltCard — subtle clamped 3D card tilt on desktop pointer move. */
export function VelocityTiltCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-3.5, 3.5]), { stiffness: 260, damping: 24 });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [3.5, -3.5]), { stiffness: 260, damping: 24 });

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  return (
    <motion.div
      ref={ref}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={onMove}
      onPointerLeave={() => {
        px.set(0);
        py.set(0);
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** 8. SkeletonHandoff — lightweight shimmer placeholder for live loading states. */
export function SkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-28 animate-pulse rounded-2xl border border-border-warm bg-gradient-to-br from-sand/80 to-card p-4"
        >
          <div className="h-4 w-16 rounded-full bg-border-warm/80" />
          <div className="mt-3 h-3 w-24 rounded bg-border-warm/60" />
          <div className="mt-4 h-3 w-12 rounded bg-border-warm/50" />
        </div>
      ))}
    </div>
  );
}
