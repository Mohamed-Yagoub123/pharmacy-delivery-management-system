import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!["SUPER_ADMIN", "PHARMACY_ADMIN"].includes(user.role)) {
    redirect("/pharmacy");
  }

  const nav = [
    { href: "/admin", label: "Overview" },
    ...(user.role === "SUPER_ADMIN"
      ? [{ href: "/admin/pharmacies", label: "Pharmacies" }]
      : []),
    { href: "/admin/users", label: "Staff & drivers" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/deliveries", label: "Deliveries" },
    { href: "/pharmacy", label: "Pharmacy desk" },
  ];

  return (
    <AppShell
      title="Admin"
      userLabel={`${user.firstName} ${user.lastName} · ${user.role}`}
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
