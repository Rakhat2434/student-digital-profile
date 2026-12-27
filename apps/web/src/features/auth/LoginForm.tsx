"use client";

import { useState } from "react";

const DEMO = [
  { label: "Student", email: "s0015@sdp.test" },
  { label: "Advisor", email: "advisor1@sdp.test" },
  { label: "Administrator", email: "admin@sdp.test" },
];

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e?: React.FormEvent, override?: { email: string; password: string }) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(override ?? { email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(res.status === 401 ? data.error : "Sign-in failed, try again");
      window.location.assign(data.redirectTo);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1">
          <label htmlFor="email" className="text-sm font-medium">E-mail</label>
          <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2" />
        </div>
        <div className="space-y-1">
          <label htmlFor="password" className="text-sm font-medium">Password</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2" />
        </div>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <div className="rounded-lg bg-accent-soft p-4">
        <p className="text-sm font-medium">Demo accounts (synthetic data)</p>
        <p className="mt-1 text-xs text-muted">Password for every account: <code>demo2026</code></p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO.map((d) => (
            <button key={d.email} type="button" className="btn-ghost" disabled={busy}
              onClick={() => submit(undefined, { email: d.email, password: "demo2026" })}>
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
