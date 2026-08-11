import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserForm } from "@/components/UserForm";
import { BackLink } from "@/components/BackLink";

export default async function NewDriverPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "SUPER_ADMIN") {
    redirect("/admin");
  }

  const pharmacies = await prisma.pharmacy.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/drivers" label="Back to drivers" />
      <h1 style={{ margin: 0 }}>Add driver</h1>
      <UserForm
        pharmacies={pharmacies}
        allowSuperAdmin={false}
        allowAddDriver
        defaultRole="DRIVER"
        lockRole
        cancelHref="/admin/drivers"
      />
    </div>
  );
}
