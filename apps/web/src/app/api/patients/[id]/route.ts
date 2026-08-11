import { NextRequest } from "next/server";
import { patientSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const { id } = await ctx.params;
      const patient = await prisma.patient.findUnique({ where: { id } });
      if (!patient) return jsonError("Patient not found", 404);
      pharmacyScope(user, patient.pharmacyId);
      return jsonOk({ patient });
    }
  );
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const { id } = await ctx.params;
      const existing = await prisma.patient.findUnique({ where: { id } });
      if (!existing) return jsonError("Patient not found", 404);
      pharmacyScope(user, existing.pharmacyId);

      const body = await req.json();
      const parsed = patientSchema.partial().safeParse(body);
      if (!parsed.success) return jsonError("Invalid data");

      const patient = await prisma.patient.update({
        where: { id },
        data: {
          firstName: body.firstName ?? undefined,
          lastName: body.lastName ?? undefined,
          phone: body.phone ?? undefined,
          email: body.email === "" ? null : body.email ?? undefined,
          addressLine1: body.addressLine1 ?? undefined,
          addressLine2:
            body.addressLine2 === "" ? null : body.addressLine2 ?? undefined,
          city: body.city ?? undefined,
          state: body.state ?? undefined,
          postalCode: body.postalCode ?? undefined,
          notes: body.notes === "" ? null : body.notes ?? undefined,
          active: typeof body.active === "boolean" ? body.active : undefined,
        },
      });
      return jsonOk({ patient });
    }
  );
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const { id } = await ctx.params;
      const existing = await prisma.patient.findUnique({ where: { id } });
      if (!existing) return jsonError("Patient not found", 404);
      pharmacyScope(user, existing.pharmacyId);

      const activeOrders = await prisma.order.count({
        where: {
          patientId: id,
          status: { in: ["PENDING", "ASSIGNED", "OUT_FOR_DELIVERY"] },
        },
      });
      if (activeOrders > 0) {
        return jsonError(
          "Cannot remove: patient has active orders. Complete or cancel them first.",
          409
        );
      }

      const orderCount = await prisma.order.count({ where: { patientId: id } });
      if (orderCount > 0) {
        await prisma.patient.update({
          where: { id },
          data: { active: false },
        });
        return jsonOk({ ok: true, softDeleted: true });
      }

      await prisma.patient.delete({ where: { id } });
      return jsonOk({ ok: true });
    }
  );
}
