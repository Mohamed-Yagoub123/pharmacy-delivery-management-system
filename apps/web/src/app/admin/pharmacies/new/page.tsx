import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PharmacyForm } from "@/components/PharmacyForm";
import { BackLink } from "@/components/BackLink";

export default async function NewPharmacyPage() {
  const user = await getSessionUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/admin");

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/pharmacies" label="Back to pharmacies" />
      <h1 style={{ margin: 0 }}>Add pharmacy</h1>
      <PharmacyForm />
    </div>
  );
}
