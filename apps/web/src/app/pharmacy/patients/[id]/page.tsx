import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PatientForm } from "@/components/PatientForm";

export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  const patient = await prisma.patient.findUnique({ where: { id } });
  if (!patient) notFound();
  if (user?.role !== "SUPER_ADMIN" && patient.pharmacyId !== user?.pharmacyId) {
    notFound();
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Edit patient</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          {patient.firstName} {patient.lastName}
        </p>
      </div>
      <PatientForm patientId={patient.id} initial={patient} />
    </div>
  );
}
