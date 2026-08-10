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
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `ORD-${stamp}-${rand}`;
}
