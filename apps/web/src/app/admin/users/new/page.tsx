import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserForm } from "@/components/UserForm";
import { BackLink } from "@/components/BackLink";

export default async function NewUserPage() {
  const user = await getSessionUser();
  const pharmacies =
    user?.role === "SUPER_ADMIN"
      ? await prisma.pharmacy.findMany({ where: { active: true }, orderBy: { name: "asc" } })
      : await prisma.pharmacy.findMany({
          where: { id: user?.pharmacyId ?? undefined },
        });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/users" label="Back to staff" />
      <h1 style={{ margin: 0 }}>Add staff</h1>
      <UserForm
        pharmacies={pharmacies}
        defaultPharmacyId={user?.pharmacyId}
        allowSuperAdmin={user?.role === "SUPER_ADMIN"}
        allowAddDriver={false}
        cancelHref="/admin/users"
      />
    </div>
  );
}
