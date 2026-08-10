"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function UserDeactivateButton({
  userId,
  active,
}: {
  userId: string;
  active: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !active }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button className="btn btn-secondary" onClick={toggle} disabled={loading}>
      {active ? "Deactivate" : "Activate"}
    </button>
  );
}
