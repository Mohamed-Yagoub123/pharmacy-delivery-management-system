import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fullName } from "@/lib/format";

export default async function AdminReportsPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/admin");

  const since = new Date();
  since.setDate(since.getDate() - 13);
  since.setHours(0, 0, 0, 0);

  const [deliveries, failed, drivers] = await Promise.all([
    prisma.delivery.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, status: true },
    }),
    prisma.delivery.findMany({
      where: { status: "FAILED", updatedAt: { gte: since } },
      select: { failureReason: true },
    }),
    prisma.user.findMany({
      where: { role: "DRIVER" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        deliveries: {
          where: { status: "DELIVERED", deliveredAt: { gte: since } },
          select: { id: true },
        },
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
  ]);

  const byDay = new Map<string, { total: number; delivered: number; failed: number }>();
  for (let i = 0; i < 14; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    byDay.set(key, { total: 0, delivered: 0, failed: 0 });
  }
  for (const d of deliveries) {
    const key = d.createdAt.toISOString().slice(0, 10);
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

  const dayRows = [...byDay.entries()];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Last 14 days — volume, failures, and driver completions.</p>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div className="stat-card">
          <div className="stat-label">Deliveries created</div>
          <div className="stat-value">{deliveries.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Failed</div>
          <div className="stat-value">{failed.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed by drivers</div>
          <div className="stat-value">
            {driverRows.reduce((sum, d) => sum + d.completed, 0)}
          </div>
        </div>
      </div>

      <div className="card card-flush">
        <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--line)" }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
            Deliveries per day
          </h2>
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
              {dayRows.map(([date, row]) => (
                <tr key={date}>
                  <td>{date}</td>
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
                {[...failReasons.entries()].length === 0 ? (
                  <tr>
                    <td colSpan={2} style={{ color: "var(--muted)" }}>
                      No failures in this period.
                    </td>
                  </tr>
                ) : (
                  [...failReasons.entries()]
                    .sort((a, b) => b[1] - a[1])
                    .map(([reason, count]) => (
                      <tr key={reason}>
                        <td>{reason}</td>
                        <td>{count}</td>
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
    </div>
  );
}
