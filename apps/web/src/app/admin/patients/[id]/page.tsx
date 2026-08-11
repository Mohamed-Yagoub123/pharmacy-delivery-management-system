import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PatientForm } from "@/components/PatientForm";
import { BackLink } from "@/components/BackLink";

export default async function AdminEditPatientPage({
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
      <BackLink href="/admin/patients" label="Back to patients" />
      <h1 style={{ margin: 0 }}>Edit patient</h1>
      <PatientForm
        listHref="/admin/patients"
        patientId={patient.id}
        initial={{
          firstName: patient.firstName,
          lastName: patient.lastName,
          phone: patient.phone,
          email: patient.email,
          addressLine1: patient.addressLine1,
          addressLine2: patient.addressLine2,
          city: patient.city,
          state: patient.state,
          postalCode: patient.postalCode,
          notes: patient.notes,
        }}
      />
    </div>
  );
}
