import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { PharmacyForm } from "@/components/PharmacyForm";

export default async function NewPharmacyPage() {
  const user = await getSessionUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/admin");

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <h1 style={{ margin: 0 }}>Add pharmacy</h1>
      <PharmacyForm />
    </div>
  );
}
