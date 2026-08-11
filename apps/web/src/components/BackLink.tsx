import Link from "next/link";

export function BackLink({
  href,
  label = "Back",
}: {
  href: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        color: "var(--brand)",
        fontWeight: 600,
        fontSize: "0.95rem",
        width: "fit-content",
      }}
    >
      <span aria-hidden="true" style={{ fontSize: "1.15rem", lineHeight: 1 }}>
        ←
      </span>
      {label}
    </Link>
  );
}
