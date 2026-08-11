"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cancel failed");
      toast("Order cancelled");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancel failed");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => setOpen(true)}
        style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
      >
        Cancel order
      </button>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="card"
      style={{ display: "grid", gap: "0.75rem", marginTop: "0.5rem", maxWidth: 420 }}
    >
      <div className="field">
        <label>Cancellation reason</label>
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
          placeholder="Why is this order being cancelled?"
        />
      </div>
      {error ? <div style={{ color: "var(--danger)" }}>{error}</div> : null}
      <div style={{ display: "flex", gap: "0.65rem" }}>
        <button className="btn btn-danger" disabled={loading || !reason.trim()}>
          {loading ? "Cancelling…" : "Confirm cancel"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={loading}
          onClick={() => setOpen(false)}
        >
          Back
        </button>
      </div>
    </form>
  );
}
