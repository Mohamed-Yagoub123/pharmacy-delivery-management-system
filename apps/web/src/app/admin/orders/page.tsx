import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { AssignDriverForm } from "@/components/AssignDriverForm";
import { formatDate, fullName } from "@/lib/format";

export default async function AdminOrdersPage() {
  const user = await getSessionUser();
  const orders = await prisma.order.findMany({
    where:
      user?.role === "SUPER_ADMIN"
        ? undefined
        : { pharmacyId: user?.pharmacyId ?? undefined },
    include: {
      patient: true,
      pharmacy: true,
      delivery: { include: { driver: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>All orders</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>Assign or reassign deliveries</p>
      </div>
      <div style={{ display: "grid", gap: "1rem" }}>
        {orders.map((order) => (
          <div key={order.id} className="card" style={{ display: "grid", gap: "0.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
              <div>
                <div style={{ fontWeight: 700 }}>
                  <Link href={`/pharmacy/orders/${order.id}`}>{order.orderNumber}</Link>
                </div>
                <div style={{ color: "var(--muted)" }}>
                  {order.pharmacy.name} · {fullName(order.patient.firstName, order.patient.lastName)}
                </div>
              </div>
              <StatusBadge status={order.status} />
            </div>
            <div>
              Driver:{" "}
              {order.delivery?.driver
                ? fullName(order.delivery.driver.firstName, order.delivery.driver.lastName)
                : "Unassigned"}{" "}
              · Created {formatDate(order.createdAt)}
            </div>
            {!["DELIVERED", "CANCELLED"].includes(order.status) ? (
              <AssignDriverForm orderId={order.id} pharmacyId={order.pharmacyId} />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
