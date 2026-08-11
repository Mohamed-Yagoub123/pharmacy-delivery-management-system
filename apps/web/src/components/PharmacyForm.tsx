"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CanadaAddressFields } from "@/components/CanadaAddressFields";
import { formatPhoneInput } from "@/lib/inputFormat";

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
    phone: formatPhoneInput(initial?.phone || ""),
    addressLine1: initial?.addressLine1 || "",
    addressLine2: initial?.addressLine2 || "",
    city: initial?.city || "",
    state: initial?.state || "ON",
    postalCode: initial?.postalCode || "",
    active: initial?.active ?? true,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [removing, setRemoving] = useState(false);

  async function onRemove() {
    if (!pharmacyId) return;
    if (!confirm("Remove this pharmacy? This cannot be undone.")) return;
    setRemoving(true);
    setError("");
    try {
      const res = await fetch(`/api/pharmacies/${pharmacyId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Remove failed");
      router.push("/admin/pharmacies");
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
    <form className="card" onSubmit={onSubmit} style={{ display: "grid", gap: "0.85rem" }}>
      <div className="field">
        <label>Name</label>
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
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
          required
          inputMode="tel"
          maxLength={12}
        />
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
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button className="btn btn-primary" disabled={loading || removing} type="submit">
          {loading ? "Saving…" : pharmacyId ? "Save changes" : "Save pharmacy"}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={loading || removing}
          onClick={() => router.push("/admin/pharmacies")}
        >
          Cancel
        </button>
        {pharmacyId ? (
          <button
            className="btn btn-danger"
            type="button"
            disabled={loading || removing}
            onClick={onRemove}
          >
            {removing ? "Removing…" : "Remove pharmacy"}
          </button>
        ) : null}
      </div>
    </form>
  );
}
