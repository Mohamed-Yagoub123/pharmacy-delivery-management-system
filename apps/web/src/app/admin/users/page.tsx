import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { roleLabel } from "@/lib/format";
import { StaffTable } from "@/components/StaffTable";

export default async function UsersPage() {
  const user = await getSessionUser();
  const users = await prisma.user.findMany({
    where: {
      role: { not: "DRIVER" },
      ...(user?.role === "SUPER_ADMIN"
        ? {}
        : { pharmacyId: user?.pharmacyId ?? undefined }),
    },
    include: { pharmacy: true },
    orderBy: [{ role: "asc" }, { lastName: "asc" }],
  });

  const rows = users.map((u) => ({
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    roleLabel: roleLabel(u.role),
    pharmacyName: u.pharmacy?.name || "",
    active: u.active,
    isSuper: u.role === "SUPER_ADMIN",
  }));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Staff</h1>
          <p>Pharmacy admins and staff accounts.</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/admin/users/new">
            Add staff
          </Link>
        </div>
      </div>
      <StaffTable rows={rows} />
    </div>
  );
}
