import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminHomePage() {
  const user = await getSessionUser();
  const pharmacyFilter =
    user?.role === "SUPER_ADMIN" ? undefined : user?.pharmacyId ?? undefined;

  const [pharmacies, staff, drivers, activeDeliveries, pendingOrders] =
    await Promise.all([
      user?.role === "SUPER_ADMIN"
        ? prisma.pharmacy.count()
        : prisma.pharmacy.count({ where: { id: pharmacyFilter } }),
      prisma.user.count({
        where: {
          pharmacyId: pharmacyFilter,
          role: { in: ["PHARMACY_ADMIN", "PHARMACY_STAFF"] },
          active: true,
        },
      }),
      prisma.user.count({
        where: { pharmacyId: pharmacyFilter, role: "DRIVER", active: true },
      }),
      prisma.delivery.count({
        where: {
          status: { in: ["ASSIGNED", "OUT_FOR_DELIVERY"] },
          order: pharmacyFilter ? { pharmacyId: pharmacyFilter } : undefined,
        },
      }),
      prisma.order.count({
        where: { pharmacyId: pharmacyFilter, status: "PENDING" },
      }),
    ]);

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Admin dashboard</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          Manage accounts, pharmacies, and delivery assignments
        </p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem" }}>
        <div className="card"><div style={{ color: "var(--muted)" }}>Pharmacies</div><div style={{ fontSize: "2rem", fontWeight: 700 }}>{pharmacies}</div></div>
        <div className="card"><div style={{ color: "var(--muted)" }}>Staff</div><div style={{ fontSize: "2rem", fontWeight: 700 }}>{staff}</div></div>
        <div className="card"><div style={{ color: "var(--muted)" }}>Drivers</div><div style={{ fontSize: "2rem", fontWeight: 700 }}>{drivers}</div></div>
        <div className="card"><div style={{ color: "var(--muted)" }}>Active deliveries</div><div style={{ fontSize: "2rem", fontWeight: 700 }}>{activeDeliveries}</div></div>
      </div>
      <div className="card">
        Pending unassigned orders: <strong>{pendingOrders}</strong>
      </div>
    </div>
  );
}
