import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatAddress } from "@/lib/format";

export default async function PharmaciesPage() {
  const user = await getSessionUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/admin");

  const pharmacies = await prisma.pharmacy.findMany({ orderBy: { name: "asc" } });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ margin: 0 }}>Pharmacies</h1>
          <p style={{ color: "var(--muted)", marginTop: 6 }}>Multi-tenant pharmacy accounts</p>
        </div>
        <Link className="btn btn-primary" href="/admin/pharmacies/new">Add pharmacy</Link>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {pharmacies.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.phone}</td>
                <td>{formatAddress(p)}</td>
                <td>
                  <span className={p.active ? "badge" : "badge danger"}>
                    {p.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <Link href={`/admin/pharmacies/${p.id}`}>Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
