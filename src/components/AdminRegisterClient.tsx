"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { PasswordInput } from "./PasswordInput";

export function AdminRegisterClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, inviteCode }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Registration failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setErr("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border-warm bg-card p-8 shadow-xl">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-espresso text-brass-light">
        <UserPlus className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-display text-3xl font-bold text-ink">Create Staff Account</h1>
      <p className="mt-1 text-sm text-ink-muted">
        <strong>Customers never need an account</strong> to book tables. Only Hotel Jatra staff can register using the Owner&apos;s secret invite code.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="regName" className="block text-xs font-bold text-ink">Full Name</label>
          <input
            id="regName"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mahesh Kale"
            className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="regEmail" className="block text-xs font-bold text-ink">Staff Email</label>
          <input
            id="regEmail"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@hoteljatra.com"
            className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="regPassword" className="block text-xs font-bold text-ink">Password (8+ chars)</label>
          <PasswordInput
            id="regPassword"
            minLength={8}
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="regInvite" className="block text-xs font-bold text-ink">Owner Invite Code</label>
          <PasswordInput
            id="regInvite"
            required
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="Secret code from owner"
            className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
          />
        </div>

        {err && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
            {err}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-crimson px-5 text-sm font-bold text-white transition hover:bg-crimson-hover disabled:opacity-60"
        >
          {loading ? "Creating Account..." : "Create Staff Account"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href="/admin/login" className="font-bold text-crimson hover:underline">
          Staff Sign In
        </Link>
      </p>
    </div>
  );
}
