import { NextRequest } from "next/server";
import { assignDriverBatchSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { assignOrderToDriver, isDriverAvailable } from "@/lib/delivery";
import { publishRealtime } from "@/lib/realtime";

export async function POST(req: NextRequest) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const body = await req.json();
      const parsed = assignDriverBatchSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(parsed.error.issues[0]?.message || "Invalid data");
      }

      const { driverId, orderIds } = parsed.data;
      const uniqueIds = [...new Set(orderIds)];

      const orders = await prisma.order.findMany({
        where: { id: { in: uniqueIds } },
        include: { delivery: true },
      });

      if (orders.length !== uniqueIds.length) {
        return jsonError("One or more orders were not found", 404);
      }

      for (const order of orders) {
        if (!order.delivery) return jsonError(`Order ${order.orderNumber} has no delivery`, 400);
        pharmacyScope(user, order.pharmacyId);
        if (["DELIVERED", "CANCELLED"].includes(order.status)) {
          return jsonError(`Cannot assign ${order.orderNumber} (completed/cancelled)`);
        }
        if (["OUT_FOR_DELIVERY"].includes(order.status)) {
          return jsonError(`Cannot assign ${order.orderNumber} (already out for delivery)`);
        }
      }

      const pharmacyIds = [...new Set(orders.map((o) => o.pharmacyId))];
      if (pharmacyIds.length !== 1) {
        return jsonError("All selected orders must belong to the same pharmacy");
      }
      const pharmacyId = pharmacyIds[0]!;

      const availability = await isDriverAvailable(driverId, pharmacyId);
      if (!availability.ok) return jsonError(availability.reason);

      await prisma.$transaction(async (tx) => {
        for (const order of orders) {
          await assignOrderToDriver(tx, {
            orderId: order.id,
            deliveryId: order.delivery!.id,
            driverId,
            actorId: user.id,
            driverFirstName: availability.driver.firstName,
            driverLastName: availability.driver.lastName,
          });
        }
      });

      publishRealtime("orders", pharmacyId);
      publishRealtime("deliveries", pharmacyId);

      return jsonOk({
        assigned: orders.length,
        driverId,
        orderIds: orders.map((o) => o.id),
      });
    }
  );
}
