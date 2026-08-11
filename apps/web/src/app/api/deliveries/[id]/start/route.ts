import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { recordStatusEvent } from "@/lib/delivery";
import { publishRealtime } from "@/lib/realtime";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["DRIVER"], async (user) => {
    const { id } = await ctx.params;
    const delivery = await prisma.delivery.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!delivery || delivery.driverId !== user.id) {
      return jsonError("Delivery not found", 404);
    }
    if (delivery.status !== "ASSIGNED") {
      return jsonError("Delivery must be assigned before starting");
    }

    const busy = await prisma.delivery.findFirst({
      where: {
        driverId: user.id,
        status: "OUT_FOR_DELIVERY",
        NOT: { id },
      },
    });
    if (busy) return jsonError("Finish your current delivery first");

    const updated = await prisma.$transaction(async (tx) => {
      await tx.delivery.update({
        where: { id },
        data: { status: "OUT_FOR_DELIVERY", startedAt: new Date() },
      });
      await tx.order.update({
        where: { id: delivery.orderId },
        data: { status: "OUT_FOR_DELIVERY" },
      });
      await recordStatusEvent(tx, id, "OUT_FOR_DELIVERY", user.id, "Driver started delivery");
      return tx.delivery.findUnique({
        where: { id },
        include: {
          order: { include: { patient: true, pharmacy: true } },
          events: { orderBy: { createdAt: "asc" } },
        },
      });
    });

    publishRealtime("deliveries", delivery.order.pharmacyId);
    publishRealtime("orders", delivery.order.pharmacyId);
    return jsonOk({ delivery: updated });
  });
}
