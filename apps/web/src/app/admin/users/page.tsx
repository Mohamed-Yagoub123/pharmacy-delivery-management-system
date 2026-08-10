import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserDeactivateButton } from "@/components/UserDeactivateButton";
import { fullName } from "@/lib/format";

export default async function UsersPage() {
  const user = await getSessionUser();
  const users = await prisma.user.findMany({
    where:
      user?.role === "SUPER_ADMIN"
        ? undefined
        : { pharmacyId: user?.pharmacyId ?? undefined },
    include: { pharmacy: true },
    orderBy: [{ role: "asc" }, { lastName: "asc" }],
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ margin: 0 }}>Staff & drivers</h1>
          <p style={{ color: "var(--muted)", marginTop: 6 }}>Manage pharmacy accounts</p>
        </div>
        <Link className="btn btn-primary" href="/admin/users/new">Add user</Link>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Pharmacy</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{fullName(u.firstName, u.lastName)}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.pharmacy?.name || "—"}</td>
                <td>
                  <span className={u.active ? "badge" : "badge danger"}>
                    {u.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <UserDeactivateButton userId={u.id} active={u.active} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
