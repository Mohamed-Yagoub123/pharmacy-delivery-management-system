import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { formatDate, fullName } from "@/lib/format";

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
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Deliveries</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>Track delivery status for your pharmacy</p>
      </div>
      <div className="card">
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
                  <Link href={`/pharmacy/orders/${d.orderId}`}>{d.order.orderNumber}</Link>
                </td>
                <td>{fullName(d.order.patient.firstName, d.order.patient.lastName)}</td>
                <td>
                  {d.driver ? fullName(d.driver.firstName, d.driver.lastName) : "Unassigned"}
                </td>
                <td><StatusBadge status={d.status} /></td>
                <td>{formatDate(d.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
