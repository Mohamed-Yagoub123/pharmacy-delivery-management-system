import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PharmacyForm } from "@/components/PharmacyForm";
import { BackLink } from "@/components/BackLink";

export default async function EditPharmacyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/admin");
  const { id } = await params;
  const pharmacy = await prisma.pharmacy.findUnique({ where: { id } });
  if (!pharmacy) notFound();

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/pharmacies" label="Back to pharmacies" />
      <div>
        <h1 style={{ margin: 0 }}>Edit pharmacy</h1>
      </div>
      <PharmacyForm pharmacyId={pharmacy.id} initial={pharmacy} />
    </div>
  );
}
