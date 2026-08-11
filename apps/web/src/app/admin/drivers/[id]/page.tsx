import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserEditForm } from "@/components/UserEditForm";
import { BackLink } from "@/components/BackLink";

export default async function EditDriverPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSessionUser();
  if (!session || session.role !== "SUPER_ADMIN") {
    redirect("/admin");
  }

  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "DRIVER") notFound();

  const pharmacies = await prisma.pharmacy.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/drivers" label="Back to drivers" />
      <h1 style={{ margin: 0 }}>Edit driver</h1>
      <UserEditForm
        user={user}
        pharmacies={pharmacies}
        allowSuperAdmin={false}
        isDriver
      />
    </div>
  );
}
