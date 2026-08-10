import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { formatDate, fullName } from "@/lib/format";

export default async function OrdersPage() {
  const user = await getSessionUser();
  const orders = await prisma.order.findMany({
    where: { pharmacyId: user?.pharmacyId ?? undefined },
    include: {
      patient: true,
      delivery: { include: { driver: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ margin: 0 }}>Orders</h1>
          <p style={{ color: "var(--muted)", marginTop: 6 }}>Delivery requests for your pharmacy</p>
        </div>
        <Link className="btn btn-primary" href="/pharmacy/orders/new">Create order</Link>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Patient</th>
              <th>Status</th>
              <th>Driver</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link href={`/pharmacy/orders/${order.id}`}>{order.orderNumber}</Link>
                </td>
                <td>{fullName(order.patient.firstName, order.patient.lastName)}</td>
                <td><StatusBadge status={order.status} /></td>
                <td>
                  {order.delivery?.driver
                    ? fullName(order.delivery.driver.firstName, order.delivery.driver.lastName)
                    : "Unassigned"}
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
