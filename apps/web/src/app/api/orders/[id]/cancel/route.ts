import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { publishRealtime } from "@/lib/realtime";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const { id } = await ctx.params;
      const body = await req.json().catch(() => ({}));
      const reason = String(body.reason || "").trim();
      if (!reason) return jsonError("Cancellation reason is required");

      const order = await prisma.order.findUnique({
        where: { id },
        include: { delivery: true },
      });
      if (!order) return jsonError("Order not found", 404);
      pharmacyScope(user, order.pharmacyId);

      if (["DELIVERED", "CANCELLED"].includes(order.status)) {
        return jsonError("This order can no longer be cancelled", 409);
      }
      if (order.delivery?.status === "OUT_FOR_DELIVERY") {
        return jsonError(
          "Cannot cancel while out for delivery. Ask the driver to fail or complete it.",
          409
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        const nextOrder = await tx.order.update({
          where: { id },
          data: { status: "CANCELLED" },
        });

        if (order.delivery) {
          await tx.delivery.update({
            where: { id: order.delivery.id },
            data: {
              status: "CANCELLED",
              failureReason: reason,
              driverId: null,
            },
          });
          await tx.deliveryStatusEvent.create({
            data: {
              deliveryId: order.delivery.id,
              status: "CANCELLED",
              note: reason,
              createdById: user.id,
            },
          });
        } else {
          const delivery = await tx.delivery.create({
            data: {
              orderId: id,
              status: "CANCELLED",
              failureReason: reason,
            },
          });
          await tx.deliveryStatusEvent.create({
            data: {
              deliveryId: delivery.id,
              status: "CANCELLED",
              note: reason,
              createdById: user.id,
            },
          });
        }

        return nextOrder;
      });

      publishRealtime("orders", order.pharmacyId);
      publishRealtime("deliveries", order.pharmacyId);
      return jsonOk({ order: updated });
    }
  );
}
