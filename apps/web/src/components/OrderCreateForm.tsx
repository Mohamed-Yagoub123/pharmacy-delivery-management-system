"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Patient = {
  id: string;
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  notes?: string | null;
};

export function OrderCreateForm({
  patients,
  detailHrefBase = "/pharmacy/orders",
}: {
  patients: Patient[];
  detailHrefBase?: string;
}) {
  const router = useRouter();
  const [patientId, setPatientId] = useState(patients[0]?.id || "");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selected = useMemo(
    () => patients.find((p) => p.id === patientId),
    [patients, patientId]
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          instructions: instructions || selected?.notes || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      router.push(`${detailHrefBase}/${data.order.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setLoading(false);
    }
  }

  if (!patients.length) {
    return <div className="card">No patients available.</div>;
  }

  return (
    <form className="card" onSubmit={onSubmit} style={{ display: "grid", gap: "0.85rem" }}>
      <div className="field">
        <label>Patient</label>
        <select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.firstName} {p.lastName}
            </option>
          ))}
        </select>
      </div>
      {selected ? (
        <div style={{ color: "var(--muted)", fontSize: "0.95rem" }}>
          Delivery address: {selected.addressLine1}
          {selected.addressLine2 ? `, ${selected.addressLine2}` : ""}, {selected.city},{" "}
          {selected.state} {selected.postalCode}
        </div>
      ) : null}
      <div className="field">
        <label>Delivery instructions</label>
        <textarea
          rows={3}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder={selected?.notes || ""}
        />
      </div>
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <button className="btn btn-primary" disabled={loading}>
        {loading ? "Creating…" : "Create order"}
      </button>
    </form>
  );
}
