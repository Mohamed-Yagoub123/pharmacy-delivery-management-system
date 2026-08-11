import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { countUnreadForUser } from "@/lib/support";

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

  const isSuper = user.role === "SUPER_ADMIN";
  const supportUnread = await countUnreadForUser(user);

  const nav = [
    { href: "/admin", label: "Overview" },
    ...(isSuper ? [{ href: "/admin/pharmacies", label: "Pharmacies" }] : []),
    { href: "/admin/users", label: "Staff" },
    ...(isSuper ? [{ href: "/admin/drivers", label: "Drivers" }] : []),
    ...(!isSuper ? [{ href: "/admin/patients", label: "Patients" }] : []),
    { href: "/admin/live-map", label: "Live map" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/dispatch", label: "Dispatch" },
    { href: "/admin/deliveries", label: "Deliveries" },
    ...(isSuper ? [{ href: "/admin/reports", label: "Reports" }] : []),
    {
      href: "/admin/support",
      label: "Support",
      badge: supportUnread || undefined,
    },
    ...(isSuper ? [{ href: "/pharmacy", label: "Pharmacy desk" }] : []),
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
