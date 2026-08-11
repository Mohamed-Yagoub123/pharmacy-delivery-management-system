import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { formatDate, fullName, initials } from "@/lib/format";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

export default async function PharmacyHomePage() {
  const user = await getSessionUser();
  const pharmacyId = user?.pharmacyId ?? undefined;

  const [patients, pending, active, recent] = await Promise.all([
    prisma.patient.count({ where: { pharmacyId, active: true } }),
    prisma.order.count({ where: { pharmacyId, status: "PENDING" } }),
    prisma.order.count({
      where: { pharmacyId, status: { in: ["ASSIGNED", "OUT_FOR_DELIVERY"] } },
    }),
    prisma.order.findMany({
      where: { pharmacyId },
      include: {
        patient: true,
        delivery: { include: { driver: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Overview</h1>
          <p>Today’s desk view — patients, pending work, and recent orders.</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/pharmacy/patients/new">
            Add patient
          </Link>
          <Link className="btn btn-secondary" href="/pharmacy/orders/new">
            Create order
          </Link>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <Stat label="Patients" value={patients} />
        <Stat label="Pending orders" value={pending} />
        <Stat label="Active deliveries" value={active} />
      </div>

      <div className="card card-flush">
        <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--line)" }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.25rem" }}>
            Recent orders
          </h2>
        </div>
        {recent.length === 0 ? (
          <div className="empty-state">
            <strong>No orders yet</strong>
            Create an order to start a delivery.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Patient</th>
                  <th>Status</th>
                  <th>Driver</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link className="link-edit" href={`/pharmacy/orders/${order.id}`}>
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">
                          {initials(order.patient.firstName, order.patient.lastName)}
                        </span>
                        <span
                          className="cell-clip"
                          title={fullName(order.patient.firstName, order.patient.lastName)}
                        >
                          {fullName(order.patient.firstName, order.patient.lastName)}
                        </span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td>
                      {order.delivery?.driver
                        ? fullName(
                            order.delivery.driver.firstName,
                            order.delivery.driver.lastName
                          )
                        : "—"}
                    </td>
                    <td style={{ color: "var(--muted)" }}>{formatDate(order.createdAt)}</td>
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
