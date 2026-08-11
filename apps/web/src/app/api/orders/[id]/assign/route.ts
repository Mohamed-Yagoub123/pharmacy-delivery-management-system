import { NextRequest } from "next/server";
import { assignDriverSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { assignOrderToDriver, isDriverAvailable } from "@/lib/delivery";
import { publishRealtime } from "@/lib/realtime";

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
        await assignOrderToDriver(tx, {
          orderId: order.id,
          deliveryId: order.delivery!.id,
          driverId: parsed.data.driverId,
          actorId: user.id,
          driverFirstName: availability.driver.firstName,
          driverLastName: availability.driver.lastName,
        });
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

      publishRealtime("orders", order.pharmacyId);
      publishRealtime("deliveries", order.pharmacyId);
      return jsonOk({ order: updated });
    }
  );
}
