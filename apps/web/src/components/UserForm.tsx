"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPhoneInput } from "@/lib/inputFormat";

type Pharmacy = { id: string; name: string };

export function UserForm({
  pharmacies,
  defaultPharmacyId,
  allowSuperAdmin,
  allowAddDriver = true,
  defaultRole = "PHARMACY_STAFF",
  lockRole = false,
  cancelHref,
}: {
  pharmacies: Pharmacy[];
  defaultPharmacyId?: string | null;
  allowSuperAdmin: boolean;
  allowAddDriver?: boolean;
  defaultRole?: string;
  lockRole?: boolean;
  cancelHref?: string;
}) {
  const router = useRouter();
  const isDriverForm = lockRole && defaultRole === "DRIVER";
  const backHref = cancelHref || (isDriverForm ? "/admin/drivers" : "/admin/users");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    role: defaultRole,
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
      router.push(backHref);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card" onSubmit={onSubmit} style={{ display: "grid", gap: "0.85rem" }}>
      <div className="form-grid-2">
        <div className="field">
          <label>First name</label>
          <input
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label>Last name</label>
          <input
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            required
          />
        </div>
      </div>
      <div className="field">
        <label>Email</label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
          autoComplete="off"
        />
      </div>
      <div className="field">
        <label>Phone</label>
        <input
          value={form.phone}
          onChange={(e) =>
            setForm({ ...form, phone: formatPhoneInput(e.target.value) })
          }
          inputMode="tel"
          required={isDriverForm}
          maxLength={12}
        />
      </div>
      <div className="field">
        <label>Password</label>
        <input
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
          minLength={6}
          autoComplete="new-password"
        />
      </div>
      <div className="field">
        <label>Role</label>
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          disabled={lockRole}
        >
          {lockRole && form.role === "DRIVER" ? (
            <option value="DRIVER">Driver</option>
          ) : (
            <>
              {allowSuperAdmin ? <option value="SUPER_ADMIN">Super admin</option> : null}
              <option value="PHARMACY_ADMIN">Pharmacy admin</option>
              <option value="PHARMACY_STAFF">Pharmacy staff</option>
              {allowAddDriver ? <option value="DRIVER">Driver</option> : null}
            </>
          )}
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
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button className="btn btn-primary" disabled={loading} type="submit">
          {loading ? "Creating…" : isDriverForm ? "Create driver" : "Create staff"}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={loading}
          onClick={() => router.push(backHref)}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
