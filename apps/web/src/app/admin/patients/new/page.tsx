import { PatientForm } from "@/components/PatientForm";
import { BackLink } from "@/components/BackLink";

export default function AdminNewPatientPage() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/admin/patients" label="Back to patients" />
      <h1 style={{ margin: 0 }}>Add patient</h1>
      <PatientForm listHref="/admin/patients" />
    </div>
  );
}
