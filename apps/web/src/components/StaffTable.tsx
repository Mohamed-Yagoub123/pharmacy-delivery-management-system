"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ActiveStatusToggle } from "@/components/ActiveStatusToggle";

type Row = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roleLabel: string;
  pharmacyName: string;
  active: boolean;
  isSuper: boolean;
};

export function StaffTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((r) =>
      `${r.firstName} ${r.lastName} ${r.email} ${r.roleLabel} ${r.pharmacyName}`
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
          placeholder="Search staff…"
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
                  <th>Email</th>
                  <th>Role</th>
                  <th>Pharmacy</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">
                          {`${u.firstName[0] || ""}${u.lastName[0] || ""}`.toUpperCase()}
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          {u.firstName} {u.lastName}
                        </span>
                      </div>
                    </td>
                    <td style={{ color: "var(--muted)" }}>{u.email}</td>
                    <td>
                      <span className="badge muted">{u.roleLabel}</span>
                    </td>
                    <td>{u.pharmacyName || "—"}</td>
                    <td>
                      {u.isSuper ? (
                        <span className="badge">Active</span>
                      ) : (
                        <ActiveStatusToggle
                          active={u.active}
                          endpoint={`/api/users/${u.id}`}
                        />
                      )}
                    </td>
                    <td>
                      <Link className="link-edit" href={`/admin/users/${u.id}`}>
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
