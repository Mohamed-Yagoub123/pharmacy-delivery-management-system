import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AdminSupportClient } from "@/components/AdminSupportClient";
import { SupportParticipantChat } from "@/components/SupportChat";

export default async function AdminSupportPage() {
  const user = await getSessionUser();
  if (!user || !["SUPER_ADMIN", "PHARMACY_ADMIN"].includes(user.role)) {
    redirect("/admin");
  }

  if (user.role === "PHARMACY_ADMIN") {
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

  return <AdminSupportClient currentUserId={user.id} />;
}
