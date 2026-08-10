"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type NavItem = { href: string; label: string };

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

  return (
    <div style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "240px 1fr" }}>
      <aside
        style={{
          background: "#0f2b22",
          color: "#e8f3ee",
          padding: "1.25rem 1rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
        }}
      >
        <div>
          <div style={{ fontSize: "0.75rem", opacity: 0.7, letterSpacing: "0.08em" }}>
            PDMS
          </div>
          <div style={{ fontSize: "1.15rem", fontWeight: 700, marginTop: 4 }}>{title}</div>
        </div>
        <nav style={{ display: "grid", gap: "0.35rem" }}>
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  padding: "0.65rem 0.75rem",
                  borderRadius: 10,
                  background: active ? "rgba(255,255,255,0.12)" : "transparent",
                  fontWeight: active ? 700 : 500,
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div style={{ marginTop: "auto" }}>
          <div style={{ fontSize: "0.85rem", opacity: 0.8, marginBottom: 8 }}>{userLabel}</div>
          <button className="btn btn-secondary" style={{ width: "100%" }} onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main style={{ padding: "1.5rem 1.75rem" }}>{children}</main>
    </div>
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
