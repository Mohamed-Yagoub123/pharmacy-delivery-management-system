import { PatientForm } from "@/components/PatientForm";

export default function NewPatientPage() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Add patient</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>Patient delivery contact details</p>
      </div>
      <PatientForm />
    </div>
  );
}
