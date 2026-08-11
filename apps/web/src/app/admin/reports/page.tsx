import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fullName, roleLabel } from "@/lib/format";
import { ReportsExport } from "@/components/ReportsExport";
import { ReportPeriodPicker } from "@/components/ReportPeriodPicker";

function formatLongDate(d: Date) {
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDayLabel(isoDate: string) {
  const d = new Date(`${isoDate}T12:00:00`);
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function toIsoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function parsePeriod(searchParams: {
  days?: string;
  from?: string;
  to?: string;
}) {
  const fromParam = searchParams.from?.trim();
  const toParam = searchParams.to?.trim();

  if (fromParam && toParam && /^\d{4}-\d{2}-\d{2}$/.test(fromParam) && /^\d{4}-\d{2}-\d{2}$/.test(toParam)) {
    let since = new Date(`${fromParam}T00:00:00`);
    let end = new Date(`${toParam}T23:59:59.999`);
    if (Number.isNaN(since.getTime()) || Number.isNaN(end.getTime()) || since > end) {
      // fall through to days
    } else {
      const maxMs = 366 * 24 * 60 * 60 * 1000;
      if (end.getTime() - since.getTime() > maxMs) {
        since = new Date(end);
        since.setDate(end.getDate() - 365);
        since.setHours(0, 0, 0, 0);
      }
      const dayCount =
        Math.floor((end.getTime() - since.getTime()) / (24 * 60 * 60 * 1000)) + 1;
      return {
        mode: "custom" as const,
        days: dayCount,
        since,
        end,
        periodLabel: "Custom range",
        fromIso: toIsoDate(since),
        toIso: toIsoDate(end),
      };
    }
  }

  const allowed = new Set([7, 14, 30, 90]);
  const parsed = Number(searchParams.days || 14);
  const days = allowed.has(parsed) ? parsed : 14;
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);

  return {
    mode: "days" as const,
    days,
    since,
    end,
    periodLabel: `Last ${days} days`,
    fromIso: toIsoDate(since),
    toIso: toIsoDate(end),
  };
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; from?: string; to?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/admin");

  const params = await searchParams;
  const period = parsePeriod(params);
  const { since, end, days, periodLabel, mode, fromIso, toIso } = period;
  const periodRange = `${formatLongDate(since)} – ${formatLongDate(end)}`;

  const [deliveries, failed, drivers, pharmacists] = await Promise.all([
    prisma.delivery.findMany({
      where: { createdAt: { gte: since, lte: end } },
      select: { createdAt: true, status: true },
    }),
    prisma.delivery.findMany({
      where: { status: "FAILED", updatedAt: { gte: since, lte: end } },
      select: { failureReason: true },
    }),
    prisma.user.findMany({
      where: { role: "DRIVER" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        deliveries: {
          where: {
            status: "DELIVERED",
            deliveredAt: { gte: since, lte: end },
          },
          select: { id: true },
        },
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    prisma.user.findMany({
      where: {
        role: { in: ["PHARMACY_STAFF", "PHARMACY_ADMIN"] },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true,
        pharmacy: { select: { name: true } },
        createdOrders: {
          where: { createdAt: { gte: since, lte: end } },
          select: { id: true },
        },
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
  ]);

  const byDay = new Map<string, { total: number; delivered: number; failed: number }>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = toIsoDate(d);
    byDay.set(key, { total: 0, delivered: 0, failed: 0 });
  }
  for (const d of deliveries) {
    const key = toIsoDate(d.createdAt);
    const row = byDay.get(key);
    if (!row) continue;
    row.total += 1;
    if (d.status === "DELIVERED") row.delivered += 1;
    if (d.status === "FAILED") row.failed += 1;
  }

  const failReasons = new Map<string, number>();
  for (const f of failed) {
    const reason = (f.failureReason || "Unspecified").trim() || "Unspecified";
    failReasons.set(reason, (failReasons.get(reason) || 0) + 1);
  }

  const driverRows = drivers
    .map((d) => ({
      id: d.id,
      name: fullName(d.firstName, d.lastName),
      completed: d.deliveries.length,
    }))
    .sort((a, b) => b.completed - a.completed);

  const pharmacistRows = pharmacists
    .map((p) => ({
      id: p.id,
      name: fullName(p.firstName, p.lastName),
      role: roleLabel(p.role),
      pharmacyName: p.pharmacy?.name || "—",
      ordersCreated: p.createdOrders.length,
    }))
    .sort((a, b) => b.ordersCreated - a.ordersCreated);

  const dayRows = [...byDay.entries()].map(([date, row]) => ({
    date,
    label: formatDayLabel(date),
    ...row,
  }));

  const failRows = [...failReasons.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => ({ reason, count }));

  const completedTotal = driverRows.reduce((sum, d) => sum + d.completed, 0);
  const pharmacistOrdersTotal = pharmacistRows.reduce(
    (sum, p) => sum + p.ordersCreated,
    0
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Delivery volume, failures, pharmacists, and driver completions for the selected period.</p>
          <div className="report-period" aria-label="Report period">
            <span className="report-period-label">{periodLabel}</span>
            <span className="report-period-range">{periodRange}</span>
          </div>
        </div>
        <ReportsExport
          periodLabel={periodLabel}
          periodRange={periodRange}
          summary={{
            created: deliveries.length,
            failed: failed.length,
            completed: completedTotal,
          }}
          dayRows={dayRows}
          failRows={failRows}
          driverRows={driverRows.map(({ name, completed }) => ({ name, completed }))}
          pharmacistRows={pharmacistRows.map(
            ({ name, role, pharmacyName, ordersCreated }) => ({
              name,
              role,
              pharmacyName,
              ordersCreated,
            })
          )}
        />
      </div>

      <div className="card" style={{ display: "grid", gap: "0.85rem" }}>
        <div>
          <strong style={{ fontFamily: "var(--font-display)", fontSize: "1.05rem" }}>
            Choose period
          </strong>
          <p style={{ margin: "0.25rem 0 0", color: "var(--muted)", fontSize: "0.9rem" }}>
            Pick a quick range or set custom start and end dates.
          </p>
        </div>
        <ReportPeriodPicker mode={mode} days={days} from={fromIso} to={toIso} />
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        <div className="stat-card">
          <div className="stat-label">Deliveries created</div>
          <div className="stat-value">{deliveries.length}</div>
          <div className="stat-hint">In this period</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Failed</div>
          <div className="stat-value">{failed.length}</div>
          <div className="stat-hint">Needs follow-up</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Orders by pharmacists</div>
          <div className="stat-value">{pharmacistOrdersTotal}</div>
          <div className="stat-hint">{pharmacistRows.length} staff listed</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed by drivers</div>
          <div className="stat-value">{completedTotal}</div>
          <div className="stat-hint">Successfully delivered</div>
        </div>
      </div>

      <div className="card card-flush">
        <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--line)" }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
            Deliveries per day
          </h2>
          <p style={{ margin: "0.35rem 0 0", color: "var(--muted)", fontSize: "0.9rem" }}>
            Daily breakdown for {periodRange}
          </p>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Created</th>
                <th>Delivered</th>
                <th>Failed</th>
              </tr>
            </thead>
            <tbody>
              {dayRows.map((row) => (
                <tr key={row.date}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{row.label}</div>
                    <div style={{ color: "var(--muted)", fontSize: "0.8rem" }}>{row.date}</div>
                  </td>
                  <td>{row.total}</td>
                  <td>{row.delivered}</td>
                  <td>{row.failed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1rem",
        }}
        className="form-grid-2"
      >
        <div className="card card-flush">
          <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
              Fail reasons
            </h2>
            <p style={{ margin: "0.35rem 0 0", color: "var(--muted)", fontSize: "0.9rem" }}>
              Why deliveries failed in this period
            </p>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reason</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {failRows.length === 0 ? (
                  <tr>
                    <td colSpan={2} style={{ color: "var(--muted)" }}>
                      No failures in this period.
                    </td>
                  </tr>
                ) : (
                  failRows.map((row) => (
                    <tr key={row.reason}>
                      <td>{row.reason}</td>
                      <td>{row.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card card-flush">
          <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--line)" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
              Driver volume
            </h2>
            <p style={{ margin: "0.35rem 0 0", color: "var(--muted)", fontSize: "0.9rem" }}>
              Completions ranked for {periodLabel.toLowerCase()}
            </p>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Completed</th>
                </tr>
              </thead>
              <tbody>
                {driverRows.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <Link className="link-edit" href={`/admin/drivers/${d.id}`}>
                        {d.name}
                      </Link>
                    </td>
                    <td>{d.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card card-flush">
        <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--line)" }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
            Pharmacists
          </h2>
          <p style={{ margin: "0.35rem 0 0", color: "var(--muted)", fontSize: "0.9rem" }}>
            Staff and pharmacy admins — orders created in this period
          </p>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Pharmacist</th>
                <th>Role</th>
                <th>Pharmacy</th>
                <th>Orders created</th>
              </tr>
            </thead>
            <tbody>
              {pharmacistRows.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ color: "var(--muted)" }}>
                    No pharmacists found.
                  </td>
                </tr>
              ) : (
                pharmacistRows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link className="link-edit" href={`/admin/users/${p.id}`}>
                        {p.name}
                      </Link>
                    </td>
                    <td>{p.role}</td>
                    <td>{p.pharmacyName}</td>
                    <td>{p.ordersCreated}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
