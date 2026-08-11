import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { getSessionUser, requireRoles, SessionUser } from "./auth";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function withAuth(
  req: NextRequest,
  roles: UserRole[] | null,
  handler: (user: SessionUser) => Promise<Response>
) {
  try {
    const user = await getSessionUser(req);
    if (!user) return jsonError("Unauthorized", 401);
    if (roles) requireRoles(user, roles);
    return await handler(user);
  } catch (err) {
    const status = (err as Error & { status?: number }).status || 500;
    const message = err instanceof Error ? err.message : "Server error";
    return jsonError(message, status);
  }
}

export function generateOrderNumber() {
  // Short readable codes, e.g. ORD-K7M2P (no 0/O/1/I)
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ORD-${code}`;
}
