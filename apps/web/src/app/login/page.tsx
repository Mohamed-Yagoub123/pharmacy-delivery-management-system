"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");

      const next = params.get("next");
      if (next) {
        router.push(next);
      } else if (data.user.role === "SUPER_ADMIN" || data.user.role === "PHARMACY_ADMIN") {
        router.push("/admin");
      } else if (data.user.role === "DRIVER") {
        setError("Drivers should use the mobile app.");
      } else {
        router.push("/pharmacy");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card login-card" onSubmit={onSubmit}>
      <div style={{ marginBottom: "1.35rem" }}>
        <div className="login-kicker">Pharmacy delivery</div>
        <h1>Sign in</h1>
        <p style={{ margin: "0.55rem 0 0", color: "var(--muted)", lineHeight: 1.45 }}>
          Manage patients, orders, and deliveries for your pharmacy.
        </p>
      </div>
      <div style={{ display: "grid", gap: "0.9rem" }}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
        {error ? (
          <div style={{ color: "var(--danger)", fontSize: "0.9rem" }}>{error}</div>
        ) : null}
        <button className="btn btn-primary" disabled={loading} style={{ marginTop: 4 }}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="login-shell">
      <section className="login-hero">
        <div className="login-brand">PDMS</div>
        <p className="login-tagline">
          Calm, clear delivery operations for modern pharmacies patients, routes, and
          drivers in one place.
        </p>
      </section>
      <section className="login-panel">
        <Suspense fallback={<div className="card login-card">Loading…</div>}>
          <LoginForm />
        </Suspense>
      </section>
    </div>
  );
}
