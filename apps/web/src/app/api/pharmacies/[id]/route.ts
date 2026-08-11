import { NextRequest } from "next/server";
import { pharmacySchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["SUPER_ADMIN"], async () => {
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = pharmacySchema.partial().safeParse(body);
    if (!parsed.success) return jsonError("Invalid data");

    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.phone !== undefined) data.phone = parsed.data.phone;
    if (parsed.data.addressLine1 !== undefined) {
      data.addressLine1 = parsed.data.addressLine1;
    }
    if (parsed.data.addressLine2 !== undefined) {
      data.addressLine2 = parsed.data.addressLine2 || null;
    }
    if (parsed.data.city !== undefined) data.city = parsed.data.city;
    if (parsed.data.state !== undefined) data.state = parsed.data.state;
    if (parsed.data.postalCode !== undefined) {
      data.postalCode = parsed.data.postalCode;
    }
    if (typeof parsed.data.active === "boolean") data.active = parsed.data.active;

    if (Object.keys(data).length === 0) {
      return jsonError("No changes provided");
    }

    const pharmacy = await prisma.pharmacy.update({
      where: { id },
      data,
    });
    return jsonOk({ pharmacy });
  });
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["SUPER_ADMIN"], async () => {
    const { id } = await ctx.params;
    const existing = await prisma.pharmacy.findUnique({ where: { id } });
    if (!existing) return jsonError("Pharmacy not found", 404);

    const [users, patients, orders] = await Promise.all([
      prisma.user.count({ where: { pharmacyId: id } }),
      prisma.patient.count({ where: { pharmacyId: id } }),
      prisma.order.count({ where: { pharmacyId: id } }),
    ]);

    if (users > 0 || patients > 0 || orders > 0) {
      return jsonError(
        "Cannot remove: pharmacy still has staff, patients, or orders. Deactivate it instead.",
        409
      );
    }

    await prisma.pharmacy.delete({ where: { id } });
    return jsonOk({ ok: true });
  });
}
