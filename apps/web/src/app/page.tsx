import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  if (user.role === "SUPER_ADMIN" || user.role === "PHARMACY_ADMIN") {
    redirect("/admin");
  }
  if (user.role === "DRIVER") {
    redirect("/login?driver=1");
  }
  redirect("/pharmacy");
}
