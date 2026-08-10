import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatAddress, fullName } from "@/lib/format";

export default async function PatientsPage() {
  const user = await getSessionUser();
  const patients = await prisma.patient.findMany({
    where: { pharmacyId: user?.pharmacyId ?? undefined, active: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={{ margin: 0 }}>Patients</h1>
          <p style={{ color: "var(--muted)", marginTop: 6 }}>Manage delivery recipients</p>
        </div>
        <Link className="btn btn-primary" href="/pharmacy/patients/new">Add patient</Link>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Address</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id}>
                <td>{fullName(p.firstName, p.lastName)}</td>
                <td>{p.phone}</td>
                <td>{formatAddress(p)}</td>
                <td>
                  <Link href={`/pharmacy/patients/${p.id}`}>Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
