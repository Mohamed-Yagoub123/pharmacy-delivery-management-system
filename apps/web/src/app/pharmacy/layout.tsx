import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { countUnreadForUser } from "@/lib/support";

export default async function PharmacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  if (user.role === "PHARMACY_ADMIN") {
    redirect("/admin");
  }

  if (!["SUPER_ADMIN", "PHARMACY_STAFF"].includes(user.role)) {
    redirect("/login");
  }

  const canOpenAdmin = user.role === "SUPER_ADMIN";
  const isStaff = user.role === "PHARMACY_STAFF";
  const supportUnread = isStaff ? await countUnreadForUser(user) : 0;

  return (
    <AppShell
      title="Pharmacy Desk"
      userLabel={`${user.firstName} ${user.lastName} · ${user.role}`}
      nav={[
        { href: "/pharmacy", label: "Overview" },
        { href: "/pharmacy/patients", label: "Patients" },
        { href: "/pharmacy/orders", label: "Orders" },
        { href: "/pharmacy/dispatch", label: "Dispatch" },
        { href: "/pharmacy/deliveries", label: "Deliveries" },
        ...(isStaff
          ? [
              {
                href: "/pharmacy/support",
                label: "Support",
                badge: supportUnread || undefined,
              },
            ]
          : []),
        ...(canOpenAdmin ? [{ href: "/admin", label: "Back to Admin" }] : []),
      ]}
    >
      {children}
    </AppShell>
  );
}
