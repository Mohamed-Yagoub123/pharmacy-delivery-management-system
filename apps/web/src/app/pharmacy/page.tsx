import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { formatDate, fullName } from "@/lib/format";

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
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Pharmacy overview</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          Create patients, place delivery orders, and assign drivers.
        </p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }}>
        <div className="card"><div style={{ color: "var(--muted)" }}>Patients</div><div style={{ fontSize: "2rem", fontWeight: 700 }}>{patients}</div></div>
        <div className="card"><div style={{ color: "var(--muted)" }}>Pending orders</div><div style={{ fontSize: "2rem", fontWeight: 700 }}>{pending}</div></div>
        <div className="card"><div style={{ color: "var(--muted)" }}>Active deliveries</div><div style={{ fontSize: "2rem", fontWeight: 700 }}>{active}</div></div>
      </div>
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <Link className="btn btn-primary" href="/pharmacy/patients/new">Add patient</Link>
        <Link className="btn btn-secondary" href="/pharmacy/orders/new">Create order</Link>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Recent orders</h2>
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
                  <Link href={`/pharmacy/orders/${order.id}`}>{order.orderNumber}</Link>
                </td>
                <td>{fullName(order.patient.firstName, order.patient.lastName)}</td>
                <td><StatusBadge status={order.status} /></td>
                <td>
                  {order.delivery?.driver
                    ? fullName(order.delivery.driver.firstName, order.delivery.driver.lastName)
                    : "—"}
                </td>
                <td>{formatDate(order.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
