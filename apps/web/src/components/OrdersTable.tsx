"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/AppShell";

type Row = {
  id: string;
  orderNumber: string;
  patientName: string;
  status: string;
  driverName: string;
  createdAt: string;
  href: string;
};

export function OrdersTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((r) =>
      `${r.orderNumber} ${r.patientName} ${r.status} ${r.driverName}`
        .toLowerCase()
        .includes(query)
    );
  }, [rows, q]);

  return (
    <>
      <div className="toolbar">
        <div style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          {filtered.length} of {rows.length}
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search orders…"
          style={{
            maxWidth: 280,
            width: "100%",
            border: "1px solid var(--line)",
            borderRadius: 11,
            padding: "0.65rem 0.8rem",
          }}
        />
      </div>
      <div className="card card-flush">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <strong>No matches</strong>
            Try a different search.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Patient</th>
                  <th>Status</th>
                  <th>Driver</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link className="link-edit" href={order.href}>
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="cell-clip" style={{ fontWeight: 600 }} title={order.patientName}>
                      {order.patientName}
                    </td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="cell-clip" title={order.driverName}>
                      {order.driverName}
                    </td>
                    <td style={{ color: "var(--muted)" }}>{order.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
