"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/AppShell";
import { useToast } from "@/components/Toast";
import { postalFsa } from "@/lib/format";

export type DispatchOrder = {
  id: string;
  orderNumber: string;
  status: string;
  patientName: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  pharmacyId: string;
  pharmacyName: string;
};

type Driver = {
  id: string;
  firstName: string;
  lastName: string;
  available: boolean;
};

type AreaGroup = {
  fsa: string;
  city: string;
  pharmacyId: string;
  pharmacyName: string;
  orders: DispatchOrder[];
};

export function DispatchBoard({
  orders,
  detailHrefBase,
  showPharmacy = false,
}: {
  orders: DispatchOrder[];
  detailHrefBase: string;
  showPharmacy?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverId, setDriverId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, AreaGroup>();
    for (const order of orders) {
      const fsa = postalFsa(order.postalCode);
      const key = `${order.pharmacyId}:${fsa}`;
      const existing = map.get(key);
      if (existing) {
        existing.orders.push(order);
      } else {
        map.set(key, {
          fsa,
          city: order.city,
          pharmacyId: order.pharmacyId,
          pharmacyName: order.pharmacyName,
          orders: [order],
        });
      }
    }
    return [...map.values()].sort((a, b) => {
      if (b.orders.length !== a.orders.length) return b.orders.length - a.orders.length;
      return a.fsa.localeCompare(b.fsa);
    });
  }, [orders]);

  const selectedOrders = useMemo(
    () => orders.filter((o) => selected.has(o.id)),
    [orders, selected]
  );

  const selectedPharmacyId = useMemo(() => {
    const ids = [...new Set(selectedOrders.map((o) => o.pharmacyId))];
    return ids.length === 1 ? ids[0]! : "";
  }, [selectedOrders]);

  useEffect(() => {
    if (!selectedPharmacyId) {
      setDrivers([]);
      setDriverId("");
      return;
    }
    let cancelled = false;
    fetch(`/api/drivers/available?pharmacyId=${selectedPharmacyId}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const list: Driver[] = data.drivers || [];
        setDrivers(list);
        const firstAvailable = list.find((d) => d.available);
        setDriverId(firstAvailable?.id || list[0]?.id || "");
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load drivers");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedPharmacyId]);

  function toggleOrder(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleGroup(group: AreaGroup) {
    const ids = group.orders.map((o) => o.id);
    const allSelected = ids.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });
  }

  async function assignSelected() {
    if (!selectedOrders.length || !driverId) return;
    const pharmacyIds = [...new Set(selectedOrders.map((o) => o.pharmacyId))];
    if (pharmacyIds.length !== 1) {
      setError("Select orders from one pharmacy only");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/orders/assign-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driverId,
          orderIds: selectedOrders.map((o) => o.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assign failed");
      toast(`Assigned ${data.assigned} order${data.assigned === 1 ? "" : "s"}`);
      setSelected(new Set());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assign failed");
    } finally {
      setLoading(false);
    }
  }

  if (orders.length === 0) {
    return (
      <div className="card empty-state">
        <strong>No orders to dispatch</strong>
        Pending and failed orders will appear here grouped by postal area.
      </div>
    );
  }

  return (
    <div className="dispatch-board">
      {groups.map((group) => {
        const allSelected = group.orders.every((o) => selected.has(o.id));
        const someSelected =
          !allSelected && group.orders.some((o) => selected.has(o.id));
        return (
          <section key={`${group.pharmacyId}:${group.fsa}`} className="dispatch-group card">
            <header className="dispatch-group-head">
              <label className="dispatch-check">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={() => toggleGroup(group)}
                />
                <span>
                  <strong>{group.fsa}</strong>
                  <span className="dispatch-meta">
                    {group.city}
                    {showPharmacy ? ` · ${group.pharmacyName}` : ""} · {group.orders.length}{" "}
                    order{group.orders.length === 1 ? "" : "s"}
                  </span>
                </span>
              </label>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "0.4rem 0.75rem", fontSize: "0.85rem" }}
                onClick={() => toggleGroup(group)}
              >
                {allSelected ? "Clear area" : "Select area"}
              </button>
            </header>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 40 }} />
                    <th>Order</th>
                    <th>Patient</th>
                    <th>Address</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {group.orders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.has(order.id)}
                          onChange={() => toggleOrder(order.id)}
                          aria-label={`Select ${order.orderNumber}`}
                        />
                      </td>
                      <td>
                        <Link className="link-edit" href={`${detailHrefBase}/${order.id}`}>
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="cell-clip" title={order.patientName}>
                        {order.patientName}
                      </td>
                      <td className="cell-clip" title={`${order.addressLine1}, ${order.postalCode}`}>
                        {order.addressLine1}
                        <span style={{ color: "var(--muted)" }}> · {order.postalCode}</span>
                      </td>
                      <td>
                        <StatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <div className="dispatch-bar">
        <div className="dispatch-bar-info">
          <strong>{selected.size}</strong> selected
          {selectedPharmacyId && drivers.length ? (
            <span className="dispatch-meta"> · {drivers.filter((d) => d.available).length} drivers available</span>
          ) : null}
        </div>
        <div className="dispatch-bar-actions">
          <select
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
            disabled={!selectedPharmacyId || loading}
            aria-label="Driver"
          >
            {!selectedPharmacyId ? (
              <option value="">Select orders first</option>
            ) : drivers.length === 0 ? (
              <option value="">No drivers</option>
            ) : (
              drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.firstName} {d.lastName}
                  {d.available ? "" : " (busy)"}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading || !selected.size || !driverId}
            onClick={assignSelected}
          >
            {loading ? "Assigning…" : "Assign selected"}
          </button>
        </div>
        {error ? <div className="dispatch-bar-error">{error}</div> : null}
      </div>
    </div>
  );
}
