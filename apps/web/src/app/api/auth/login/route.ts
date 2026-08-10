import { NextRequest } from "next/server";
import { loginSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import {
  setAuthCookie,
  signToken,
  verifyPassword,
} from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid credentials payload");

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });
    if (!user || !user.active) return jsonError("Invalid email or password", 401);

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) return jsonError("Invalid email or password", 401);

    const session = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      pharmacyId: user.pharmacyId,
      active: user.active,
    };
    const token = await signToken(session);
    await setAuthCookie(token);

    return jsonOk({ user: session, token });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Login failed", 500);
  }
}
