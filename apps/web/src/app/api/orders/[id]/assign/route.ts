import { NextRequest } from "next/server";
import { assignDriverSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { isDriverAvailable, recordStatusEvent } from "@/lib/delivery";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const { id } = await ctx.params;
      const body = await req.json();
      const parsed = assignDriverSchema.safeParse(body);
      if (!parsed.success) return jsonError("driverId required");

      const order = await prisma.order.findUnique({
        where: { id },
        include: { delivery: true },
      });
      if (!order || !order.delivery) return jsonError("Order not found", 404);
      pharmacyScope(user, order.pharmacyId);

      if (["DELIVERED", "CANCELLED"].includes(order.status)) {
        return jsonError("Cannot assign a completed/cancelled order");
      }

      const availability = await isDriverAvailable(
        parsed.data.driverId,
        order.pharmacyId
      );
      if (!availability.ok) return jsonError(availability.reason);

      const updated = await prisma.$transaction(async (tx) => {
        await tx.delivery.update({
          where: { id: order.delivery!.id },
          data: {
            driverId: parsed.data.driverId,
            status: "ASSIGNED",
            assignedAt: new Date(),
            failureReason: null,
          },
        });
        await tx.order.update({
          where: { id: order.id },
          data: { status: "ASSIGNED" },
        });
        await recordStatusEvent(
          tx,
          order.delivery!.id,
          "ASSIGNED",
          user.id,
          `Assigned to driver ${availability.driver.firstName} ${availability.driver.lastName}`
        );
        return tx.order.findUnique({
          where: { id: order.id },
          include: {
            patient: true,
            delivery: {
              include: {
                driver: {
                  select: { id: true, firstName: true, lastName: true, phone: true },
                },
                events: { orderBy: { createdAt: "asc" } },
              },
            },
          },
        });
      });

      return jsonOk({ order: updated });
    }
  );
}
