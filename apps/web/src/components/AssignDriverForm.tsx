"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";

type Driver = {
  id: string;
  firstName: string;
  lastName: string;
  available: boolean;
};

export function AssignDriverForm({
  orderId,
  pharmacyId,
}: {
  orderId: string;
  pharmacyId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverId, setDriverId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/drivers/available?pharmacyId=${pharmacyId}`)
      .then((r) => r.json())
      .then((data) => {
        setDrivers(data.drivers || []);
        const firstAvailable = (data.drivers || []).find((d: Driver) => d.available);
        setDriverId(firstAvailable?.id || data.drivers?.[0]?.id || "");
      })
      .catch(() => setError("Failed to load drivers"));
  }, [pharmacyId]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/${orderId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driverId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assign failed");
      toast("Driver assigned");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assign failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="order-assign" onSubmit={onSubmit}>
      <div className="field">
        <label>Assign driver</label>
        <select value={driverId} onChange={(e) => setDriverId(e.target.value)} required>
          {drivers.length === 0 ? <option value="">No drivers</option> : null}
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.firstName} {d.lastName} {d.available ? "" : "(busy)"}
            </option>
          ))}
        </select>
      </div>
      <button className="btn btn-primary" disabled={loading || !driverId}>
        {loading ? "Assigning…" : "Assign"}
      </button>
      {error ? (
        <div style={{ color: "var(--danger)", width: "100%", fontSize: "0.9rem" }}>
          {error}
        </div>
      ) : null}
    </form>
  );
}
