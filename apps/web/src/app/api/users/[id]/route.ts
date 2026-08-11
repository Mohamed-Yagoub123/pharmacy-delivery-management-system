import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    const { id } = await ctx.params;
    const existing = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        active: true,
        pharmacyId: true,
        pharmacy: { select: { id: true, name: true } },
      },
    });
    if (!existing) return jsonError("User not found", 404);

    if (user.role === "PHARMACY_ADMIN") {
      pharmacyScope(user, existing.pharmacyId);
      if (existing.role === "SUPER_ADMIN" || existing.role === "DRIVER") {
        return jsonError("Forbidden", 403);
      }
    }

    return jsonOk({ user: existing });
  });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    const { id } = await ctx.params;
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return jsonError("User not found", 404);

    if (user.role === "PHARMACY_ADMIN") {
      pharmacyScope(user, existing.pharmacyId);
      if (existing.role === "SUPER_ADMIN" || existing.role === "DRIVER") {
        return jsonError("Forbidden", 403);
      }
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.firstName === "string" && body.firstName.trim()) {
      data.firstName = body.firstName.trim();
    }
    if (typeof body.lastName === "string" && body.lastName.trim()) {
      data.lastName = body.lastName.trim();
    }
    if (typeof body.phone === "string") data.phone = body.phone.trim() || null;
    if (typeof body.active === "boolean") {
      if (existing.role === "SUPER_ADMIN") {
        return jsonError("Super admin cannot be deactivated", 403);
      }
      data.active = body.active;
    }

    if (typeof body.email === "string" && body.email.trim()) {
      const email = body.email.trim().toLowerCase();
      if (email !== existing.email) {
        const taken = await prisma.user.findUnique({ where: { email } });
        if (taken) return jsonError("Email already in use");
        data.email = email;
      }
    }

    if (typeof body.password === "string" && body.password.length > 0) {
      if (body.password.length < 6) {
        return jsonError("Password must be at least 6 characters");
      }
      data.passwordHash = await hashPassword(body.password);
    }

    if (typeof body.role === "string" && body.role !== existing.role) {
      if (existing.role === "DRIVER" || body.role === "DRIVER") {
        return jsonError("Cannot change driver role here");
      }
      if (user.role === "PHARMACY_ADMIN" && body.role === "SUPER_ADMIN") {
        return jsonError("Cannot assign super admin", 403);
      }
      if (
        !["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"].includes(body.role)
      ) {
        return jsonError("Invalid role");
      }
      if (user.role !== "SUPER_ADMIN" && body.role === "SUPER_ADMIN") {
        return jsonError("Forbidden", 403);
      }
      data.role = body.role;
      if (body.role === "SUPER_ADMIN") {
        data.pharmacyId = null;
      }
    }

    if (body.pharmacyId !== undefined) {
      if (existing.role === "SUPER_ADMIN" || data.role === "SUPER_ADMIN") {
        data.pharmacyId = null;
      } else if (user.role === "SUPER_ADMIN") {
        data.pharmacyId = body.pharmacyId || null;
      } else if (user.role === "PHARMACY_ADMIN") {
        // Pharmacy admin can only keep users in their pharmacy
        if (body.pharmacyId && body.pharmacyId !== user.pharmacyId) {
          return jsonError("Cannot move user to another pharmacy", 403);
        }
        data.pharmacyId = user.pharmacyId;
      }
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

export async function DELETE(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    const { id } = await ctx.params;
    if (id === user.id) {
      return jsonError("You cannot remove your own account", 400);
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return jsonError("User not found", 404);

    if (existing.role === "SUPER_ADMIN") {
      return jsonError("Super admin cannot be removed", 403);
    }

    if (user.role === "PHARMACY_ADMIN") {
      pharmacyScope(user, existing.pharmacyId);
      if (existing.role === "DRIVER") {
        return jsonError("Forbidden", 403);
      }
    }

    const activeDelivery = await prisma.delivery.findFirst({
      where: {
        driverId: id,
        status: { in: ["ASSIGNED", "OUT_FOR_DELIVERY"] },
      },
    });
    if (activeDelivery) {
      return jsonError("Cannot remove: user has active deliveries", 409);
    }

    const createdOrders = await prisma.order.count({
      where: { createdById: id },
    });
    if (createdOrders > 0) {
      return jsonError(
        "Cannot remove: user created orders. Deactivate the account instead.",
        409
      );
    }

    await prisma.$transaction(async (tx) => {
      // Keep history: unassign completed/failed deliveries from this driver
      await tx.delivery.updateMany({
        where: { driverId: id },
        data: { driverId: null },
      });
      await tx.user.delete({ where: { id } });
    });

    return jsonOk({ ok: true });
  });
}
