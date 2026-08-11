import { PatientForm } from "@/components/PatientForm";
import { BackLink } from "@/components/BackLink";

export default function NewPatientPage() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <BackLink href="/pharmacy/patients" label="Back to patients" />
      <h1 style={{ margin: 0 }}>Add patient</h1>
      <PatientForm />
    </div>
  );
}
