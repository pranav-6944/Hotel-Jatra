"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { PasswordInput } from "./PasswordInput";

export function AdminLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Login failed.");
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
        <Lock className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-display text-3xl font-bold text-ink">Staff Dashboard Login</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Customers never need login. This portal is strictly for Hotel Jatra staff and owner.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="adminEmail" className="block text-xs font-bold text-ink">
            Staff Email
          </label>
          <input
            id="adminEmail"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@hoteljatra.local"
            className="mt-1 min-h-11 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="adminPassword" className="block text-xs font-bold text-ink">
            Password
          </label>
          <PasswordInput
            id="adminPassword"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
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
          className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-espresso px-5 text-sm font-bold text-brass-light transition hover:bg-espresso-soft disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In to Dashboard"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-ink-muted">
        New Hotel Jatra staff member?{" "}
        <Link href="/admin/register" className="font-bold text-crimson hover:underline">
          Create Staff Account
        </Link>
      </p>
    </div>
  );
}
