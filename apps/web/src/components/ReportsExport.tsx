"use client";

type DayRow = { date: string; label: string; total: number; delivered: number; failed: number };
type FailRow = { reason: string; count: number };
type DriverRow = { name: string; completed: number };
type PharmacistRow = {
  name: string;
  role: string;
  pharmacyName: string;
  ordersCreated: number;
};

export function ReportsExport({
  periodLabel,
  periodRange,
  summary,
  dayRows,
  failRows,
  driverRows,
  pharmacistRows,
}: {
  periodLabel: string;
  periodRange: string;
  summary: { created: number; failed: number; completed: number };
  dayRows: DayRow[];
  failRows: FailRow[];
  driverRows: DriverRow[];
  pharmacistRows: PharmacistRow[];
}) {
  function downloadExcel() {
    const lines: string[] = [];
    lines.push(`Report period,${csvEscape(periodRange)}`);
    lines.push(`Label,${csvEscape(periodLabel)}`);
    lines.push("");
    lines.push("Summary");
    lines.push("Metric,Value");
    lines.push(`Deliveries created,${summary.created}`);
    lines.push(`Failed,${summary.failed}`);
    lines.push(`Completed by drivers,${summary.completed}`);
    lines.push("");
    lines.push("Deliveries per day");
    lines.push("Date,Created,Delivered,Failed");
    for (const row of dayRows) {
      lines.push(`${csvEscape(row.label)},${row.total},${row.delivered},${row.failed}`);
    }
    lines.push("");
    lines.push("Fail reasons");
    lines.push("Reason,Count");
    if (failRows.length === 0) lines.push("No failures,0");
    else for (const row of failRows) lines.push(`${csvEscape(row.reason)},${row.count}`);
    lines.push("");
    lines.push("Pharmacists");
    lines.push("Pharmacist,Role,Pharmacy,Orders created");
    for (const row of pharmacistRows) {
      lines.push(
        `${csvEscape(row.name)},${csvEscape(row.role)},${csvEscape(row.pharmacyName)},${row.ordersCreated}`
      );
    }
    lines.push("");
    lines.push("Driver volume");
    lines.push("Driver,Completed");
    for (const row of driverRows) {
      lines.push(`${csvEscape(row.name)},${row.completed}`);
    }

    const blob = new Blob(["\ufeff" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pdms-report-${dayRows[0]?.date || "export"}-to-${dayRows.at(-1)?.date || "now"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    const failHtml =
      failRows.length === 0
        ? `<tr><td colspan="2">No failures in this period.</td></tr>`
        : failRows
            .map((r) => `<tr><td>${esc(r.reason)}</td><td>${r.count}</td></tr>`)
            .join("");
    const dayHtml = dayRows
      .map(
        (r) =>
          `<tr><td>${esc(r.label)}</td><td>${r.total}</td><td>${r.delivered}</td><td>${r.failed}</td></tr>`
      )
      .join("");
    const driverHtml = driverRows
      .map((r) => `<tr><td>${esc(r.name)}</td><td>${r.completed}</td></tr>`)
      .join("");
    const pharmacistHtml =
      pharmacistRows.length === 0
        ? `<tr><td colspan="4">No pharmacists found.</td></tr>`
        : pharmacistRows
            .map(
              (r) =>
                `<tr><td>${esc(r.name)}</td><td>${esc(r.role)}</td><td>${esc(r.pharmacyName)}</td><td>${r.ordersCreated}</td></tr>`
            )
            .join("");

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>PDMS Report — ${esc(periodRange)}</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; color: #12241c; margin: 32px; }
    h1 { font-size: 22px; margin: 0 0 6px; }
    .muted { color: #5a6d63; margin: 0 0 18px; font-size: 13px; }
    .period { display: inline-block; background: #e8f3ee; color: #0a4d37; padding: 6px 10px; border-radius: 8px; font-weight: 700; font-size: 13px; margin-bottom: 18px; }
    .stats { display: flex; gap: 12px; margin-bottom: 22px; }
    .stat { flex: 1; border: 1px solid #d3dfd8; border-radius: 10px; padding: 10px 12px; }
    .stat strong { display: block; font-size: 20px; }
    .stat span { color: #5a6d63; font-size: 12px; }
    h2 { font-size: 16px; margin: 22px 0 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 8px; }
    th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid #d3dfd8; }
    th { background: #f7fbf8; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>
  <h1>Delivery reports</h1>
  <p class="muted">Pharmacy Delivery Management System</p>
  <div class="period">${esc(periodLabel)} · ${esc(periodRange)}</div>
  <div class="stats">
    <div class="stat"><span>Deliveries created</span><strong>${summary.created}</strong></div>
    <div class="stat"><span>Failed</span><strong>${summary.failed}</strong></div>
    <div class="stat"><span>Completed by drivers</span><strong>${summary.completed}</strong></div>
  </div>
  <h2>Deliveries per day</h2>
  <table><thead><tr><th>Date</th><th>Created</th><th>Delivered</th><th>Failed</th></tr></thead><tbody>${dayHtml}</tbody></table>
  <h2>Fail reasons</h2>
  <table><thead><tr><th>Reason</th><th>Count</th></tr></thead><tbody>${failHtml}</tbody></table>
  <h2>Pharmacists</h2>
  <table><thead><tr><th>Pharmacist</th><th>Role</th><th>Pharmacy</th><th>Orders created</th></tr></thead><tbody>${pharmacistHtml}</tbody></table>
  <h2>Driver volume</h2>
  <table><thead><tr><th>Driver</th><th>Completed</th></tr></thead><tbody>${driverHtml}</tbody></table>
  <script>window.onload = function () { window.print(); }</script>
</body>
</html>`;

    const w = window.open("", "_blank");
    if (!w) {
      alert("Allow pop-ups to export PDF.");
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  return (
    <div className="page-actions">
      <button type="button" className="btn btn-secondary" onClick={exportPdf}>
        Export PDF
      </button>
      <button type="button" className="btn btn-primary" onClick={downloadExcel}>
        Export Excel
      </button>
    </div>
  );
}

function csvEscape(value: string) {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
