"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import "leaflet/dist/leaflet.css";

type DriverPin = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  pharmacyName: string | null;
  lat: number | null;
  lng: number | null;
  lastLocationAt: string | null;
  online: boolean;
  currentDelivery: {
    id: string;
    status: string;
    orderNumber: string;
  } | null;
};

const MapInner = dynamic(() => import("./LiveDriversMapInner"), {
  ssr: false,
  loading: () => (
    <div className="card" style={{ height: 480, display: "grid", placeItems: "center" }}>
      Loading map…
    </div>
  ),
});

export function LiveDriversMap() {
  const [drivers, setDrivers] = useState<DriverPin[]>([]);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/drivers/locations");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load drivers");
        if (!cancelled) {
          setDrivers(data.drivers || []);
          setUpdatedAt(new Date());
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      }
    }

    load();
    const timer = setInterval(load, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const located = useMemo(
    () => drivers.filter((d) => d.lat != null && d.lng != null),
    [drivers]
  );

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <h1 style={{ margin: 0 }}>Live map</h1>
        <div style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          {updatedAt ? updatedAt.toLocaleTimeString() : ""}
          {located.length > 0 || drivers.length > 0
            ? ` · ${located.length} located · ${drivers.filter((d) => d.online).length} online`
            : ""}
        </div>
      </div>

      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}

      <MapInner drivers={located} />

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Drivers</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Driver</th>
              <th>Pharmacy</th>
              <th>Status</th>
              <th>Delivery</th>
              <th>Last seen</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((d) => (
              <tr key={d.id}>
                <td>
                  {d.firstName} {d.lastName}
                </td>
                <td>{d.pharmacyName || "—"}</td>
                <td>
                  <span className={d.online ? "badge" : "badge muted"}>
                    {d.online ? "Online" : d.lat != null ? "Stale" : "No GPS yet"}
                  </span>
                </td>
                <td>
                  {d.currentDelivery
                    ? `${d.currentDelivery.orderNumber} (${d.currentDelivery.status.replaceAll("_", " ")})`
                    : "Available"}
                </td>
                <td>
                  {d.lastLocationAt
                    ? new Date(d.lastLocationAt).toLocaleString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
