"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Row = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  href: string;
};

export function PatientsTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((r) =>
      `${r.firstName} ${r.lastName} ${r.phone} ${r.address}`.toLowerCase().includes(query)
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
          placeholder="Search patients…"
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
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">
                          {`${p.firstName[0] || ""}${p.lastName[0] || ""}`.toUpperCase()}
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          {p.firstName} {p.lastName}
                        </span>
                      </div>
                    </td>
                    <td>{p.phone}</td>
                    <td style={{ color: "var(--muted)" }}>{p.address}</td>
                    <td>
                      <Link className="link-edit" href={p.href}>
                        Edit
                      </Link>
                    </td>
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
