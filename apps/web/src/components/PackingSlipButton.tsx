"use client";

import { QRCodeSVG } from "qrcode.react";
import { formatAddress, fullName } from "@/lib/format";

type SlipOrder = {
  orderNumber: string;
  qrPayload: string;
  instructions?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  patient: { firstName: string; lastName: string; phone: string };
  pharmacy?: { name: string; phone?: string } | null;
};

export function PackingSlipButton({ order }: { order: SlipOrder }) {
  function printSlip() {
    const address = formatAddress(order);
    const patient = fullName(order.patient.firstName, order.patient.lastName);
    const pharmacy = order.pharmacy?.name || "Pharmacy";
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Packing slip · ${esc(order.orderNumber)}</title>
  <style>
    @page { margin: 12mm; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #12241c; margin: 0; padding: 16px; }
    .row { display: flex; justify-content: space-between; gap: 24px; align-items: flex-start; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    .muted { color: #5a6d63; font-size: 13px; }
    .box { border: 1px solid #d3dfd8; border-radius: 12px; padding: 14px; margin-top: 16px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #5a6d63; margin-bottom: 4px; }
    .value { font-size: 15px; font-weight: 600; }
    .qr { text-align: center; }
    .qr svg { width: 160px; height: 160px; }
    .code { font-family: ui-monospace, monospace; font-size: 12px; margin-top: 8px; word-break: break-all; }
    @media print { button { display: none !important; } }
  </style>
</head>
<body>
  <div class="row">
    <div>
      <div class="muted">${esc(pharmacy)} delivery bag</div>
      <h1>${esc(order.orderNumber)}</h1>
      <div class="muted">Scan QR at delivery to confirm</div>
    </div>
    <div class="qr" id="qr"></div>
  </div>
  <div class="box">
    <div class="label">Patient</div>
    <div class="value">${esc(patient)}</div>
    <div class="muted">${esc(order.patient.phone)}</div>
  </div>
  <div class="box">
    <div class="label">Deliver to</div>
    <div class="value">${esc(address)}</div>
  </div>
  <div class="box">
    <div class="label">Instructions</div>
    <div class="value">${esc(order.instructions || "None")}</div>
  </div>
  <div class="box">
    <div class="label">QR payload</div>
    <div class="code">${esc(order.qrPayload)}</div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js"></script>
  <script>
    QRCode.toCanvas(document.createElement('canvas'), ${JSON.stringify(order.qrPayload)}, { width: 160, margin: 1 }, function (err, canvas) {
      if (err) return;
      document.getElementById('qr').appendChild(canvas);
      setTimeout(function () { window.print(); }, 200);
    });
  </script>
</body>
</html>`;

    const w = window.open("", "_blank", "noopener,noreferrer,width=720,height=900");
    if (!w) {
      alert("Allow pop-ups to print the packing slip.");
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "start" }}>
      <div
        style={{
          padding: "0.75rem",
          border: "1px solid var(--line)",
          borderRadius: 12,
          background: "white",
        }}
      >
        <QRCodeSVG value={order.qrPayload} size={132} includeMargin />
      </div>
      <button type="button" className="btn btn-secondary" onClick={printSlip}>
        Print packing slip
      </button>
    </div>
  );
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
