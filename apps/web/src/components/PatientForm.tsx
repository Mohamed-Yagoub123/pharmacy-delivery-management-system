"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CanadaAddressFields } from "@/components/CanadaAddressFields";
import { formatPhoneInput } from "@/lib/inputFormat";
import { useToast } from "@/components/Toast";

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
  listHref = "/pharmacy/patients",
}: {
  initial?: PatientValues;
  patientId?: string;
  listHref?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [form, setForm] = useState<PatientValues>({
    firstName: initial?.firstName || "",
    lastName: initial?.lastName || "",
    phone: formatPhoneInput(initial?.phone || ""),
    email: initial?.email || "",
    addressLine1: initial?.addressLine1 || "",
    addressLine2: initial?.addressLine2 || "",
    city: initial?.city || "",
    state: initial?.state || "ON",
    postalCode: initial?.postalCode || "",
    notes: initial?.notes || "",
  });

  async function onRemove() {
    if (!patientId) return;
    if (!confirm("Remove this patient? This cannot be undone.")) return;
    setRemoving(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Remove failed");
      toast("Patient removed");
      router.push(listHref);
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
      const res = await fetch(patientId ? `/api/patients/${patientId}` : "/api/patients", {
        method: patientId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast(patientId ? "Patient updated" : "Patient saved");
      router.push(listHref);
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
      <div className="form-grid-2">
        <div className="field">
          <label>Phone</label>
          <input
            value={form.phone}
            onChange={(e) =>
              setForm({ ...form, phone: formatPhoneInput(e.target.value) })
            }
            required
            inputMode="tel"
            maxLength={12}
          />
        </div>
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            value={form.email || ""}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
      </div>

      <CanadaAddressFields
        value={{
          addressLine1: form.addressLine1,
          addressLine2: form.addressLine2 || "",
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
        }}
        onChange={(address) =>
          setForm({
            ...form,
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2 || "",
            city: address.city,
            state: address.state,
            postalCode: address.postalCode,
          })
        }
      />

      <div className="field">
        <label>Delivery instructions</label>
        <textarea
          rows={3}
          value={form.notes || ""}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button className="btn btn-primary" disabled={loading || removing} type="submit">
          {loading ? "Saving…" : patientId ? "Save changes" : "Save patient"}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={loading || removing}
          onClick={() => router.push(listHref)}
        >
          Cancel
        </button>
        {patientId ? (
          <button
            className="btn btn-danger"
            type="button"
            disabled={loading || removing}
            onClick={onRemove}
          >
            {removing ? "Removing…" : "Remove patient"}
          </button>
        ) : null}
      </div>
    </form>
  );
}
