"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("staff@greenleaf.demo");
  const [password, setPassword] = useState("password123");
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
        setError("Drivers should use the Expo mobile app. Token issued for API testing.");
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
    <form className="card" onSubmit={onSubmit} style={{ width: "100%", maxWidth: 420 }}>
      <div style={{ marginBottom: "1.25rem" }}>
        <div style={{ fontSize: "0.8rem", color: "var(--muted)", letterSpacing: "0.08em" }}>
          PHARMACY DELIVERY
        </div>
        <h1 style={{ margin: "0.35rem 0 0", fontSize: "1.75rem" }}>Sign in</h1>
        <p style={{ margin: "0.5rem 0 0", color: "var(--muted)" }}>
          Admin and pharmacy staff use this web app. Drivers use the Expo app.
        </p>
      </div>
      <div style={{ display: "grid", gap: "0.85rem" }}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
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
          />
        </div>
        {error ? <div style={{ color: "var(--danger)", fontSize: "0.9rem" }}>{error}</div> : null}
        <button className="btn btn-primary" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </div>
      <div style={{ marginTop: "1rem", fontSize: "0.85rem", color: "var(--muted)" }}>
        Demo: admin@pdms.demo / staff@greenleaf.demo / password123
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "1.5rem",
      }}
    >
      <Suspense fallback={<div className="card">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
