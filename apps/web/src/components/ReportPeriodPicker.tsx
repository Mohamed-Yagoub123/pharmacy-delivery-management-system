"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

const PRESETS = [
  { days: 7, label: "7 days" },
  { days: 14, label: "14 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
] as const;

export function ReportPeriodPicker({
  mode,
  days,
  from,
  to,
}: {
  mode: "days" | "custom";
  days: number;
  from: string;
  to: string;
}) {
  const router = useRouter();
  const [customFrom, setCustomFrom] = useState(from);
  const [customTo, setCustomTo] = useState(to);

  function goDays(nextDays: number) {
    router.push(`/admin/reports?days=${nextDays}`);
  }

  function onCustom(e: FormEvent) {
    e.preventDefault();
    if (!customFrom || !customTo) return;
    if (customFrom > customTo) {
      alert("Start date must be on or before the end date.");
      return;
    }
    router.push(`/admin/reports?from=${customFrom}&to=${customTo}`);
  }

  return (
    <div className="report-period-controls">
      <div className="report-period-presets" role="group" aria-label="Quick period">
        {PRESETS.map((p) => (
          <button
            key={p.days}
            type="button"
            className={
              mode === "days" && days === p.days
                ? "btn btn-primary"
                : "btn btn-secondary"
            }
            style={{ padding: "0.45rem 0.8rem", fontSize: "0.88rem" }}
            onClick={() => goDays(p.days)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <form className="report-period-custom" onSubmit={onCustom}>
        <label className="field" style={{ margin: 0, minWidth: 140 }}>
          <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>From</span>
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            required
          />
        </label>
        <label className="field" style={{ margin: 0, minWidth: 140 }}>
          <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>To</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            required
          />
        </label>
        <button
          type="submit"
          className={mode === "custom" ? "btn btn-primary" : "btn btn-secondary"}
          style={{ alignSelf: "end" }}
        >
          Apply dates
        </button>
      </form>
    </div>
  );
}
