import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ActiveStatusToggle } from "@/components/ActiveStatusToggle";
import { fullName, initials } from "@/lib/format";

export default async function AdminDriversPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "SUPER_ADMIN") {
    redirect("/admin");
  }

  const drivers = await prisma.user.findMany({
    where: { role: "DRIVER" },
    include: { pharmacy: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Drivers</h1>
          <p>Delivery drivers across all pharmacies.</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/admin/drivers/new">
            Add driver
          </Link>
        </div>
      </div>

      <div className="card card-flush">
        {drivers.length === 0 ? (
          <div className="empty-state">
            <strong>No drivers yet</strong>
            Add a driver to assign deliveries.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Pharmacy</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">{initials(d.firstName, d.lastName)}</span>
                        <span style={{ fontWeight: 600 }}>
                          {fullName(d.firstName, d.lastName)}
                        </span>
                      </div>
                    </td>
                    <td style={{ color: "var(--muted)" }}>{d.email}</td>
                    <td>{d.phone || "—"}</td>
                    <td>{d.pharmacy?.name || "—"}</td>
                    <td>
                      <ActiveStatusToggle
                        active={d.active}
                        endpoint={`/api/users/${d.id}`}
                      />
                    </td>
                    <td>
                      <Link className="link-edit" href={`/admin/drivers/${d.id}`}>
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
