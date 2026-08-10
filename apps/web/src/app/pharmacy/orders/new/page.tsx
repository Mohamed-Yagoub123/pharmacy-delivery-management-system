import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrderCreateForm } from "@/components/OrderCreateForm";

export default async function NewOrderPage() {
  const user = await getSessionUser();
  const patients = await prisma.patient.findMany({
    where: { pharmacyId: user?.pharmacyId ?? undefined, active: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Create order</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          Creates a delivery request and QR payload for the driver scan
        </p>
      </div>
      <OrderCreateForm patients={patients} />
    </div>
  );
}
