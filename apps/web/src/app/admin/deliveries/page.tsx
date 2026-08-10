import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { formatDate, fullName } from "@/lib/format";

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
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Deliveries</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          Delivery history and driver availability
        </p>
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Driver availability</h3>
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
                <td>{fullName(d.firstName, d.lastName)}</td>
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
      <div className="card">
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
                  <Link href={`/pharmacy/orders/${d.orderId}`}>{d.order.orderNumber}</Link>
                </td>
                <td>{d.order.pharmacy.name}</td>
                <td>{fullName(d.order.patient.firstName, d.order.patient.lastName)}</td>
                <td>{d.driver ? fullName(d.driver.firstName, d.driver.lastName) : "—"}</td>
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
