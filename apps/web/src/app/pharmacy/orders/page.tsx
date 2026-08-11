import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, fullName } from "@/lib/format";
import { OrdersTable } from "@/components/OrdersTable";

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
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Orders</h1>
          <p>Orders created from the pharmacy desk.</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/pharmacy/orders/new">
            Create order
          </Link>
        </div>
      </div>
      {orders.length === 0 ? (
        <div className="card empty-state">
          <strong>No orders yet</strong>
          Create an order to start a delivery.
        </div>
      ) : (
        <OrdersTable
          rows={orders.map((order) => ({
            id: order.id,
            orderNumber: order.orderNumber,
            patientName: fullName(order.patient.firstName, order.patient.lastName),
            status: order.status,
            driverName: order.delivery?.driver
              ? fullName(
                  order.delivery.driver.firstName,
                  order.delivery.driver.lastName
                )
              : "Unassigned",
            createdAt: formatDate(order.createdAt),
            href: `/pharmacy/orders/${order.id}`,
          }))}
        />
      )}
    </div>
  );
}
