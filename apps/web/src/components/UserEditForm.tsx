"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPhoneInput } from "@/lib/inputFormat";

type Pharmacy = { id: string; name: string };

type EditUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: string;
  active: boolean;
  pharmacyId: string | null;
};

export function UserEditForm({
  user,
  pharmacies,
  allowSuperAdmin,
  isDriver,
}: {
  user: EditUser;
  pharmacies: Pharmacy[];
  allowSuperAdmin: boolean;
  isDriver: boolean;
}) {
  const router = useRouter();
  const backHref = isDriver ? "/admin/drivers" : "/admin/users";
  const [form, setForm] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: formatPhoneInput(user.phone || ""),
    password: "",
    role: user.role,
    pharmacyId: user.pharmacyId || pharmacies[0]?.id || "",
    active: user.active,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [removing, setRemoving] = useState(false);

  async function onRemove() {
    const label = isDriver ? "driver" : "staff member";
    if (!confirm(`Remove this ${label}? This cannot be undone.`)) return;
    setRemoving(true);
    setError("");
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Remove failed");
      router.push(backHref);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Remove failed");
    } finally {
      setRemoving(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        active: form.active,
        pharmacyId: form.role === "SUPER_ADMIN" ? null : form.pharmacyId,
      };
      if (!isDriver) payload.role = form.role;
      if (form.password.trim()) payload.password = form.password.trim();

      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      router.push(backHref);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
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
          required={isDriver}
          maxLength={12}
        />
      </div>
      <div className="field">
        <label>New password</label>
        <input
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Leave blank to keep current"
          minLength={6}
          autoComplete="new-password"
        />
      </div>
      {!isDriver ? (
        <div className="field">
          <label>Role</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            disabled={user.role === "SUPER_ADMIN" && !allowSuperAdmin}
          >
            {allowSuperAdmin || form.role === "SUPER_ADMIN" ? (
              <option value="SUPER_ADMIN">Super admin</option>
            ) : null}
            <option value="PHARMACY_ADMIN">Pharmacy admin</option>
            <option value="PHARMACY_STAFF">Pharmacy staff</option>
          </select>
        </div>
      ) : (
        <div className="field">
          <label>Role</label>
          <input value="Driver" disabled />
        </div>
      )}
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
      {user.role === "SUPER_ADMIN" ? (
        <div style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          Super admin is always active and cannot be deactivated.
        </div>
      ) : (
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          />
          Active
        </label>
      )}
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button className="btn btn-primary" disabled={loading || removing} type="submit">
          {loading ? "Saving…" : "Save changes"}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={loading || removing}
          onClick={() => router.push(backHref)}
        >
          Cancel
        </button>
        {user.role !== "SUPER_ADMIN" ? (
          <button
            className="btn btn-danger"
            type="button"
            disabled={loading || removing}
            onClick={onRemove}
          >
            {removing ? "Removing…" : isDriver ? "Remove driver" : "Remove staff"}
          </button>
        ) : null}
      </div>
    </form>
  );
}
