"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type PatientValues = {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  notes?: string | null;
};

export function PatientForm({
  initial,
  patientId,
}: {
  initial?: PatientValues;
  patientId?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<PatientValues>({
    firstName: initial?.firstName || "",
    lastName: initial?.lastName || "",
    phone: initial?.phone || "",
    email: initial?.email || "",
    addressLine1: initial?.addressLine1 || "",
    addressLine2: initial?.addressLine2 || "",
    city: initial?.city || "",
    state: initial?.state || "",
    postalCode: initial?.postalCode || "",
    notes: initial?.notes || "",
  });

  function set<K extends keyof PatientValues>(key: K, value: PatientValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(patientId ? `/api/patients/${patientId}` : "/api/patients", {
        method: patientId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      router.push("/pharmacy/patients");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card" onSubmit={onSubmit} style={{ display: "grid", gap: "0.85rem", maxWidth: 720 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
        <div className="field"><label>First name</label><input value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required /></div>
        <div className="field"><label>Last name</label><input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} required /></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
        <div className="field"><label>Phone</label><input value={form.phone} onChange={(e) => set("phone", e.target.value)} required /></div>
        <div className="field"><label>Email</label><input value={form.email || ""} onChange={(e) => set("email", e.target.value)} /></div>
      </div>
      <div className="field"><label>Address line 1</label><input value={form.addressLine1} onChange={(e) => set("addressLine1", e.target.value)} required /></div>
      <div className="field"><label>Address line 2</label><input value={form.addressLine2 || ""} onChange={(e) => set("addressLine2", e.target.value)} /></div>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "0.85rem" }}>
        <div className="field"><label>City</label><input value={form.city} onChange={(e) => set("city", e.target.value)} required /></div>
        <div className="field"><label>State</label><input value={form.state} onChange={(e) => set("state", e.target.value)} required /></div>
        <div className="field"><label>Postal code</label><input value={form.postalCode} onChange={(e) => set("postalCode", e.target.value)} required /></div>
      </div>
      <div className="field"><label>Notes / delivery instructions</label><textarea rows={3} value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} /></div>
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <button className="btn btn-primary" disabled={loading}>{loading ? "Saving…" : "Save patient"}</button>
    </form>
  );
}
