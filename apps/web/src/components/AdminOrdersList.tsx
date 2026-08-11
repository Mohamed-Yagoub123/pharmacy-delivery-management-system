"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/AppShell";
import { AssignDriverForm } from "@/components/AssignDriverForm";
import { orderTone } from "@/lib/format";

type OrderRow = {
  id: string;
  orderNumber: string;
  status: string;
  pharmacyId: string;
  pharmacyName: string;
  patientName: string;
  patientInitials: string;
  driverName: string;
  createdAt: string;
  canAssign: boolean;
};

export function AdminOrdersList({ rows }: { rows: OrderRow[] }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((r) =>
      `${r.orderNumber} ${r.patientName} ${r.pharmacyName} ${r.status} ${r.driverName}`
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
      {filtered.length === 0 ? (
        <div className="card empty-state">
          <strong>No matches</strong>
          Try a different search.
        </div>
      ) : (
        <div className="order-list">
          {filtered.map((order) => (
            <div key={order.id} className={`order-card ${orderTone(order.status)}`}>
              <div className="order-card-top">
                <div>
                  <Link className="link-edit" href={`/admin/orders/${order.id}`}>
                    <span style={{ fontFamily: "var(--font-display)", fontSize: "1.15rem" }}>
                      {order.orderNumber}
                    </span>
                  </Link>
                  <div className="person-cell" style={{ marginTop: 8 }}>
                    <span className="avatar">{order.patientInitials}</span>
                    <span className="cell-clip" title={`${order.patientName} · ${order.pharmacyName}`}>
                      {order.patientName}
                      <span style={{ color: "var(--muted)" }}> · {order.pharmacyName}</span>
                    </span>
                  </div>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <div className="order-card-meta">
                Driver: {order.driverName} · Created {order.createdAt}
              </div>
              {order.canAssign ? (
                <AssignDriverForm orderId={order.id} pharmacyId={order.pharmacyId} />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
