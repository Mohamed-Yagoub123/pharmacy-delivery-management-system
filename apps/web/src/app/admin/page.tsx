import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

export default async function AdminHomePage() {
  const user = await getSessionUser();
  const isSuper = user?.role === "SUPER_ADMIN";
  const pharmacyFilter = isSuper ? undefined : user?.pharmacyId ?? undefined;

  const [pharmacies, staff, drivers, patients, activeDeliveries, pendingOrders] =
    await Promise.all([
      isSuper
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
      prisma.patient.count({
        where: { pharmacyId: pharmacyFilter, active: true },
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
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>
            {isSuper
              ? "Network overview across pharmacies, staff, and live deliveries."
              : "Your pharmacy at a glance — patients, orders, and active routes."}
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/admin/live-map">
            Live map
          </Link>
          {isSuper ? (
            <Link className="btn btn-secondary" href="/admin/drivers/new">
              Add driver
            </Link>
          ) : (
            <Link className="btn btn-secondary" href="/admin/patients/new">
              Add patient
            </Link>
          )}
        </div>
      </div>

      <div className="stat-grid">
        {isSuper ? (
          <Stat label="Pharmacies" value={pharmacies} />
        ) : (
          <Stat label="Patients" value={patients} />
        )}
        <Stat label="Staff" value={staff} />
        {isSuper ? (
          <Stat label="Drivers" value={drivers} />
        ) : (
          <Stat label="Pending orders" value={pendingOrders} />
        )}
        <Stat label="Active deliveries" value={activeDeliveries} />
      </div>

      {isSuper ? (
        <div className="card" style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 700 }}>Pending orders</div>
            <div style={{ color: "var(--muted)", marginTop: 4 }}>
              Across all pharmacies waiting for assignment
            </div>
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 650 }}>
            {pendingOrders}
          </div>
        </div>
      ) : null}
    </div>
  );
}
