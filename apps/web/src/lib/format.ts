export function fullName(first: string, last: string) {
  return `${first} ${last}`;
}

export function initials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export function roleLabel(role: string) {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super admin";
    case "PHARMACY_ADMIN":
      return "Pharmacy admin";
    case "PHARMACY_STAFF":
      return "Staff";
    case "DRIVER":
      return "Driver";
    default:
      return role;
  }
}

export function formatAddress(parts: {
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
}) {
  return [
    parts.addressLine1,
    parts.addressLine2,
    `${parts.city}, ${parts.state} ${parts.postalCode}`,
  ]
    .filter(Boolean)
    .join(", ");
}

export function formatDate(value?: string | Date | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

/** Canadian FSA (forward sortation area) — first 3 postal characters. */
export function postalFsa(postalCode?: string | null) {
  const normalized = (postalCode || "").replace(/\s/g, "").toUpperCase();
  if (normalized.length < 3) return "Other";
  return normalized.slice(0, 3);
}

export function orderTone(status: string) {
  if (status === "FAILED" || status === "CANCELLED") return "is-danger";
  if (status === "OUT_FOR_DELIVERY" || status === "ASSIGNED") return "is-warn";
  if (status === "PENDING") return "is-muted";
  return "";
}
