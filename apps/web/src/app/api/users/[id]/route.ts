import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    const { id } = await ctx.params;
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return jsonError("User not found", 404);

    if (user.role === "PHARMACY_ADMIN") {
      pharmacyScope(user, existing.pharmacyId);
      if (existing.role === "SUPER_ADMIN") {
        return jsonError("Forbidden", 403);
      }
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (typeof body.firstName === "string") data.firstName = body.firstName;
    if (typeof body.lastName === "string") data.lastName = body.lastName;
    if (typeof body.phone === "string") data.phone = body.phone || null;
    if (typeof body.active === "boolean") data.active = body.active;
    if (typeof body.password === "string" && body.password.length >= 6) {
      data.passwordHash = await hashPassword(body.password);
    }
    if (user.role === "SUPER_ADMIN" && body.pharmacyId !== undefined) {
      data.pharmacyId = body.pharmacyId;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        active: true,
        pharmacyId: true,
      },
    });
    return jsonOk({ user: updated });
  });
}
