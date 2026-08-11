import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/AppShell";
import { AssignDriverForm } from "@/components/AssignDriverForm";
import { CancelOrderButton } from "@/components/CancelOrderButton";
import { BackLink } from "@/components/BackLink";
import { formatAddress, formatDate, fullName } from "@/lib/format";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      patient: true,
      delivery: {
        include: {
          driver: true,
          events: { orderBy: { createdAt: "asc" } },
        },
      },
    },
  });
  if (!order) notFound();
  if (user?.role !== "SUPER_ADMIN" && order.pharmacyId !== user?.pharmacyId) {
    notFound();
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/orders" label="Back to orders" />
      <div>
        <h1 style={{ margin: 0 }}>{order.orderNumber}</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          QR payload: <code>{order.qrPayload}</code>
        </p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "1rem" }}>
        <div className="card" style={{ display: "grid", gap: "0.75rem" }}>
          <div>
            <strong>Status:</strong> <StatusBadge status={order.status} />
          </div>
          <div>
            <strong>Patient:</strong>{" "}
            {fullName(order.patient.firstName, order.patient.lastName)} · {order.patient.phone}
          </div>
          <div>
            <strong>Address:</strong> {formatAddress(order)}
          </div>
          <div>
            <strong>Instructions:</strong> {order.instructions || "—"}
          </div>
          <div>
            <strong>Driver:</strong>{" "}
            {order.delivery?.driver
              ? fullName(order.delivery.driver.firstName, order.delivery.driver.lastName)
              : "Unassigned"}
          </div>
          {order.delivery?.deliveredAt ? (
            <div>
              <strong>Delivered:</strong> {formatDate(order.delivery.deliveredAt)}
              {order.delivery.deliveryLat != null
                ? ` @ ${order.delivery.deliveryLat.toFixed(5)}, ${order.delivery.deliveryLng?.toFixed(5)}`
                : ""}
            </div>
          ) : null}
          {order.delivery?.failureReason ? (
            <div style={{ color: "var(--danger)" }}>
              <strong>Failure:</strong> {order.delivery.failureReason}
            </div>
          ) : null}
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Assign driver</h3>
          {!["DELIVERED", "CANCELLED"].includes(order.status) ? (
            <AssignDriverForm orderId={order.id} pharmacyId={order.pharmacyId} />
          ) : (
            <div style={{ color: "var(--muted)" }}>Assignment closed for this order.</div>
          )}
          {!["DELIVERED", "CANCELLED", "OUT_FOR_DELIVERY"].includes(order.status) ? (
            <div style={{ marginTop: "0.85rem" }}>
              <CancelOrderButton orderId={order.id} />
            </div>
          ) : null}
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Status timeline</h3>
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Status</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {(order.delivery?.events || []).map((event) => (
              <tr key={event.id}>
                <td>{formatDate(event.createdAt)}</td>
                <td>
                  <StatusBadge status={event.status} />
                </td>
                <td>{event.note || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
