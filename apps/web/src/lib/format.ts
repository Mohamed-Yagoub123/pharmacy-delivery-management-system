export function fullName(first: string, last: string) {
  return `${first} ${last}`;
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
