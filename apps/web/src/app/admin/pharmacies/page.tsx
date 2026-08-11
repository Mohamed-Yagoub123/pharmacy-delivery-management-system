import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatAddress } from "@/lib/format";
import { ActiveStatusToggle } from "@/components/ActiveStatusToggle";

function pharmacyInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

export default async function PharmaciesPage() {
  const user = await getSessionUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/admin");

  const pharmacies = await prisma.pharmacy.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Pharmacies</h1>
          <p>Locations in your delivery network.</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/admin/pharmacies/new">
            Add pharmacy
          </Link>
        </div>
      </div>

      <div className="card card-flush">
        {pharmacies.length === 0 ? (
          <div className="empty-state">
            <strong>No pharmacies yet</strong>
            Add a pharmacy to onboard staff and drivers.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pharmacies.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">{pharmacyInitials(p.name)}</span>
                        <span style={{ fontWeight: 600 }}>{p.name}</span>
                      </div>
                    </td>
                    <td>{p.phone}</td>
                    <td style={{ color: "var(--muted)" }}>{formatAddress(p)}</td>
                    <td>
                      <ActiveStatusToggle
                        active={p.active}
                        endpoint={`/api/pharmacies/${p.id}`}
                      />
                    </td>
                    <td>
                      <Link className="link-edit" href={`/admin/pharmacies/${p.id}`}>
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
    </div>
  );
}
