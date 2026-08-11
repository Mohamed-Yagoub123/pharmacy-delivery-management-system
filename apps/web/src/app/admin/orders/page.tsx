import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminOrdersList } from "@/components/AdminOrdersList";
import { formatDate, fullName, initials } from "@/lib/format";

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

  const rows = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    pharmacyId: order.pharmacyId,
    pharmacyName: order.pharmacy.name,
    patientName: fullName(order.patient.firstName, order.patient.lastName),
    patientInitials: initials(order.patient.firstName, order.patient.lastName),
    driverName: order.delivery?.driver
      ? fullName(order.delivery.driver.firstName, order.delivery.driver.lastName)
      : "Unassigned",
    createdAt: formatDate(order.createdAt),
    canAssign: !["DELIVERED", "CANCELLED"].includes(order.status),
  }));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Orders</h1>
          <p>Track assignments and delivery progress.</p>
        </div>
        <div className="page-actions">
          {user?.role === "PHARMACY_ADMIN" ? (
            <Link className="btn btn-primary" href="/admin/orders/new">
              Create order
            </Link>
          ) : null}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="card empty-state">
          <strong>No orders yet</strong>
          Create an order to start a delivery.
        </div>
      ) : (
        <AdminOrdersList rows={rows} />
      )}
    </div>
  );
}
