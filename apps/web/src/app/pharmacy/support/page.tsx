import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { SupportParticipantChat } from "@/components/SupportChat";

export default async function PharmacySupportPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "PHARMACY_STAFF") redirect("/pharmacy");

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Support</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          Chat with Super Admin
        </p>
      </div>
      <SupportParticipantChat currentUserId={user.id} />
    </div>
  );
}
