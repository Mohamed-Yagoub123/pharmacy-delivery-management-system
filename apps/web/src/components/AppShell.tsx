"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ToastProvider } from "@/components/Toast";
import { RealtimeRefresh } from "@/components/RealtimeRefresh";

type NavItem = { href: string; label: string; badge?: number };

function NavSection({
  label,
  items,
  pathname,
}: {
  label: string;
  items: NavItem[];
  pathname: string;
}) {
  if (!items.length) return null;
  return (
    <div className="shell-nav-section">
      <div className="shell-nav-label">{label}</div>
      <div className="shell-nav-list">
        {items.map((item) => {
          const exactOnly = item.href === "/admin" || item.href === "/pharmacy";
          const active = exactOnly
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shell-nav-link${active ? " active" : ""}`}
            >
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="nav-badge">{item.badge > 9 ? "9+" : item.badge}</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function AppShell({
  title,
  nav,
  userLabel,
  children,
}: {
  title: string;
  nav: NavItem[];
  userLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const overview = nav.filter(
    (n) => n.href === "/admin" || n.href === "/pharmacy"
  );
  const manage = nav.filter((n) =>
    [
      "/admin/pharmacies",
      "/admin/users",
      "/admin/drivers",
      "/admin/patients",
      "/pharmacy/patients",
    ].includes(n.href)
  );
  const operations = nav.filter((n) =>
    [
      "/admin/live-map",
      "/admin/orders",
      "/admin/dispatch",
      "/admin/deliveries",
      "/admin/reports",
      "/pharmacy/orders",
      "/pharmacy/dispatch",
      "/pharmacy/deliveries",
    ].includes(n.href)
  );
  const support = nav.filter((n) =>
    ["/admin/support", "/pharmacy/support"].includes(n.href)
  );
  const extra = nav.filter(
    (n) =>
      !overview.includes(n) &&
      !manage.includes(n) &&
      !operations.includes(n) &&
      !support.includes(n)
  );

  return (
    <ToastProvider>
      <RealtimeRefresh />
      <div className="shell">
        <aside className="shell-aside">
          <div className="shell-brand">
            <div className="shell-mark" aria-hidden>
              Rx
            </div>
            <div>
              <div className="shell-brand-kicker">PDMS</div>
              <div className="shell-brand-title">{title}</div>
            </div>
          </div>

          <nav className="shell-nav">
            <NavSection label="Overview" items={overview} pathname={pathname} />
            <NavSection label="Manage" items={manage} pathname={pathname} />
            <NavSection label="Operations" items={operations} pathname={pathname} />
            <NavSection label="Support" items={support} pathname={pathname} />
            <NavSection label="More" items={extra} pathname={pathname} />
          </nav>

          <div className="shell-footer">
            <div className="shell-user">{userLabel}</div>
            <button className="btn btn-secondary shell-logout" onClick={logout}>
              Sign out
            </button>
          </div>
        </aside>
        <main className="shell-main">{children}</main>
      </div>
    </ToastProvider>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "FAILED" || status === "CANCELLED"
      ? "badge danger"
      : status === "OUT_FOR_DELIVERY" || status === "ASSIGNED"
        ? "badge warn"
        : status === "DELIVERED"
          ? "badge"
          : "badge muted";
  return <span className={cls}>{status.replaceAll("_", " ")}</span>;
}
