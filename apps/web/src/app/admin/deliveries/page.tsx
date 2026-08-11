import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { formatDate, fullName, initials } from "@/lib/format";

export default async function AdminDeliveriesPage() {
  const user = await getSessionUser();
  const deliveries = await prisma.delivery.findMany({
    where:
      user?.role === "SUPER_ADMIN"
        ? undefined
        : { order: { pharmacyId: user?.pharmacyId ?? undefined } },
    include: {
      driver: true,
      order: { include: { patient: true, pharmacy: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const drivers = await prisma.user.findMany({
    where: {
      role: "DRIVER",
      active: true,
      ...(user?.role === "SUPER_ADMIN"
        ? {}
        : { pharmacyId: user?.pharmacyId ?? undefined }),
    },
    include: {
      deliveries: {
        where: { status: "OUT_FOR_DELIVERY" },
        select: { id: true },
      },
    },
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Deliveries</h1>
          <p>Live driver availability and delivery history.</p>
        </div>
      </div>

      <div className="card card-flush">
        <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--line)" }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
            Driver availability
          </h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Availability</th>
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
                  <td>
                    <span className={d.deliveries.length ? "badge warn" : "badge"}>
                      {d.deliveries.length ? "On delivery" : "Available"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card card-flush">
        {deliveries.length === 0 ? (
          <div className="empty-state">
            <strong>No deliveries yet</strong>
            Assign a driver to an order to create a delivery.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Pharmacy</th>
                  <th>Patient</th>
                  <th>Driver</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <Link className="link-edit" href={`/admin/orders/${d.orderId}`}>
                        {d.order.orderNumber}
                      </Link>
                    </td>
                    <td>{d.order.pharmacy.name}</td>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">
                          {initials(d.order.patient.firstName, d.order.patient.lastName)}
                        </span>
                        <span>
                          {fullName(d.order.patient.firstName, d.order.patient.lastName)}
                        </span>
                      </div>
                    </td>
                    <td>
                      {d.driver ? fullName(d.driver.firstName, d.driver.lastName) : "—"}
                    </td>
                    <td>
                      <StatusBadge status={d.status} />
                    </td>
                    <td style={{ color: "var(--muted)" }}>{formatDate(d.updatedAt)}</td>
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
