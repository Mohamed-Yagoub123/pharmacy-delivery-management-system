"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  active: boolean;
  endpoint: string;
};

export function ActiveStatusToggle({ active, endpoint }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggle() {
    setLoading(true);
    try {
      await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !active }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      className={active ? "badge" : "badge danger"}
      onClick={toggle}
      disabled={loading}
      title={active ? "Click to deactivate" : "Click to activate"}
      style={{
        border: "none",
        cursor: loading ? "wait" : "pointer",
        opacity: loading ? 0.7 : 1,
      }}
    >
      {loading ? "…" : active ? "Active" : "Inactive"}
    </button>
  );
}
