"use client";

import { useState } from "react";
import { SupportAdminChat } from "@/components/SupportChat";

export function AdminSupportClient({ currentUserId }: { currentUserId: string }) {
  const [channel, setChannel] = useState<"DRIVER" | "PHARMACY">("DRIVER");

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div>
        <h1 style={{ margin: 0 }}>Support</h1>
        <p style={{ color: "var(--muted)", marginTop: 6 }}>
          1:1 chat with drivers, pharmacy staff, or pharmacy admins
        </p>
      </div>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button
          type="button"
          className={channel === "DRIVER" ? "btn btn-primary" : "btn btn-secondary"}
          onClick={() => setChannel("DRIVER")}
        >
          Driver chat
        </button>
        <button
          type="button"
          className={channel === "PHARMACY" ? "btn btn-primary" : "btn btn-secondary"}
          onClick={() => setChannel("PHARMACY")}
        >
          Pharmacy chat
        </button>
      </div>
      <SupportAdminChat channel={channel} currentUserId={currentUserId} />
    </div>
  );
}
