import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatAddress } from "@/lib/format";
import { PatientsTable } from "@/components/PatientsTable";

export default async function PatientsPage() {
  const user = await getSessionUser();
  const patients = await prisma.patient.findMany({
    where: { pharmacyId: user?.pharmacyId ?? undefined, active: true },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Patients</h1>
          <p>Delivery contacts for your pharmacy.</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary" href="/pharmacy/patients/new">
            Add patient
          </Link>
        </div>
      </div>
      {patients.length === 0 ? (
        <div className="card empty-state">
          <strong>No patients yet</strong>
          Add a patient to create delivery orders.
        </div>
      ) : (
        <PatientsTable
          rows={patients.map((p) => ({
            id: p.id,
            firstName: p.firstName,
            lastName: p.lastName,
            phone: p.phone,
            address: formatAddress(p),
            href: `/pharmacy/patients/${p.id}`,
          }))}
        />
      )}
    </div>
  );
}
