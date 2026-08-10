"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Pharmacy = { id: string; name: string };

export function UserForm({
  pharmacies,
  defaultPharmacyId,
  allowSuperAdmin,
}: {
  pharmacies: Pharmacy[];
  defaultPharmacyId?: string | null;
  allowSuperAdmin: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "password123",
    role: "PHARMACY_STAFF",
    pharmacyId: defaultPharmacyId || pharmacies[0]?.id || "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          pharmacyId: form.role === "SUPER_ADMIN" ? null : form.pharmacyId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      router.push("/admin/users");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card" onSubmit={onSubmit} style={{ display: "grid", gap: "0.85rem", maxWidth: 720 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
        <div className="field"><label>First name</label><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required /></div>
        <div className="field"><label>Last name</label><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required /></div>
      </div>
      <div className="field"><label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
      <div className="field"><label>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
      <div className="field"><label>Password</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>
      <div className="field">
        <label>Role</label>
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {allowSuperAdmin ? <option value="SUPER_ADMIN">Super admin</option> : null}
          <option value="PHARMACY_ADMIN">Pharmacy admin</option>
          <option value="PHARMACY_STAFF">Pharmacy staff</option>
          <option value="DRIVER">Driver</option>
        </select>
      </div>
      {form.role !== "SUPER_ADMIN" ? (
        <div className="field">
          <label>Pharmacy</label>
          <select
            value={form.pharmacyId}
            onChange={(e) => setForm({ ...form, pharmacyId: e.target.value })}
            required
          >
            {pharmacies.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      ) : null}
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <button className="btn btn-primary" disabled={loading}>{loading ? "Creating…" : "Create user"}</button>
    </form>
  );
}
