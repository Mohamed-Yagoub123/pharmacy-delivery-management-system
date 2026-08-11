import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OrderCreateForm } from "@/components/OrderCreateForm";
import { BackLink } from "@/components/BackLink";

export default async function AdminNewOrderPage() {
  const user = await getSessionUser();
  const patients = await prisma.patient.findMany({
    where: { pharmacyId: user?.pharmacyId ?? undefined, active: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/orders" label="Back to orders" />
      <h1 style={{ margin: 0 }}>Create order</h1>
      <OrderCreateForm patients={patients} detailHrefBase="/admin/orders" />
    </div>
  );
}
