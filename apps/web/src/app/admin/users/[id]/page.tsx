import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserEditForm } from "@/components/UserEditForm";
import { BackLink } from "@/components/BackLink";

export default async function EditStaffPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSessionUser();
  if (!session || !["SUPER_ADMIN", "PHARMACY_ADMIN"].includes(session.role)) {
    redirect("/login");
  }

  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role === "DRIVER") notFound();
  if (session.role === "PHARMACY_ADMIN") {
    if (user.role === "SUPER_ADMIN" || user.pharmacyId !== session.pharmacyId) {
      notFound();
    }
  }

  const pharmacies =
    session.role === "SUPER_ADMIN"
      ? await prisma.pharmacy.findMany({ where: { active: true }, orderBy: { name: "asc" } })
      : await prisma.pharmacy.findMany({
          where: { id: session.pharmacyId ?? undefined },
        });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/users" label="Back to staff" />
      <h1 style={{ margin: 0 }}>Edit staff</h1>
      <UserEditForm
        user={user}
        pharmacies={pharmacies}
        allowSuperAdmin={session.role === "SUPER_ADMIN"}
        isDriver={false}
      />
    </div>
  );
}
