import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { formatDate, fullName, initials } from "@/lib/format";

export default async function PharmacyDeliveriesPage() {
  const user = await getSessionUser();
  const deliveries = await prisma.delivery.findMany({
    where: { order: { pharmacyId: user?.pharmacyId ?? undefined } },
    include: {
      driver: true,
      order: { include: { patient: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Deliveries</h1>
          <p>Delivery status for your pharmacy orders.</p>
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
                      <Link className="link-edit" href={`/pharmacy/orders/${d.orderId}`}>
                        {d.order.orderNumber}
                      </Link>
                    </td>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">
                          {initials(d.order.patient.firstName, d.order.patient.lastName)}
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          {fullName(d.order.patient.firstName, d.order.patient.lastName)}
                        </span>
                      </div>
                    </td>
                    <td>
                      {d.driver
                        ? fullName(d.driver.firstName, d.driver.lastName)
                        : "Unassigned"}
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
