"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Values = {
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  active?: boolean;
};

export function PharmacyForm({
  initial,
  pharmacyId,
}: {
  initial?: Values;
  pharmacyId?: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Values>({
    name: initial?.name || "",
    phone: initial?.phone || "",
    addressLine1: initial?.addressLine1 || "",
    addressLine2: initial?.addressLine2 || "",
    city: initial?.city || "",
    state: initial?.state || "",
    postalCode: initial?.postalCode || "",
    active: initial?.active ?? true,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        pharmacyId ? `/api/pharmacies/${pharmacyId}` : "/api/pharmacies",
        {
          method: pharmacyId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      router.push("/admin/pharmacies");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card" onSubmit={onSubmit} style={{ display: "grid", gap: "0.85rem", maxWidth: 720 }}>
      <div className="field"><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
      <div className="field"><label>Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
      <div className="field"><label>Address line 1</label><input value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} required /></div>
      <div className="field"><label>Address line 2</label><input value={form.addressLine2 || ""} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} /></div>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "0.85rem" }}>
        <div className="field"><label>City</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></div>
        <div className="field"><label>State</label><input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required /></div>
        <div className="field"><label>Postal code</label><input value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} required /></div>
      </div>
      {pharmacyId ? (
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={!!form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          />
          Active
        </label>
      ) : null}
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <button className="btn btn-primary" disabled={loading}>{loading ? "Saving…" : "Save pharmacy"}</button>
    </form>
  );
}
