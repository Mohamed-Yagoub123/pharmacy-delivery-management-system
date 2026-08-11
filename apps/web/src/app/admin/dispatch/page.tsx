import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DispatchBoard } from "@/components/DispatchBoard";
import { fullName } from "@/lib/format";

export default async function AdminDispatchPage() {
  const user = await getSessionUser();
  const orders = await prisma.order.findMany({
    where: {
      status: { in: ["PENDING", "FAILED"] },
      ...(user?.role === "SUPER_ADMIN"
        ? {}
        : { pharmacyId: user?.pharmacyId ?? undefined }),
    },
    include: {
      patient: true,
      pharmacy: true,
    },
    orderBy: { createdAt: "asc" },
  });

  const rows = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    patientName: fullName(order.patient.firstName, order.patient.lastName),
    addressLine1: order.addressLine1,
    city: order.city,
    state: order.state,
    postalCode: order.postalCode,
    pharmacyId: order.pharmacyId,
    pharmacyName: order.pharmacy.name,
  }));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Dispatch</h1>
          <p>Group pending orders by postal area and assign a driver to a whole area at once.</p>
        </div>
      </div>
      <DispatchBoard
        orders={rows}
        detailHrefBase="/admin/orders"
        showPharmacy={user?.role === "SUPER_ADMIN"}
      />
    </div>
  );
}
