import { NextRequest } from "next/server";
import { deliveryCompleteSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { recordStatusEvent } from "@/lib/delivery";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["DRIVER"], async (user) => {
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = deliveryCompleteSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid data");

    const delivery = await prisma.delivery.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!delivery || delivery.driverId !== user.id) {
      return jsonError("Delivery not found", 404);
    }
    if (delivery.status !== "OUT_FOR_DELIVERY") {
      return jsonError("Delivery must be out for delivery");
    }

    const expected = delivery.order.qrPayload;
    const scanned = parsed.data.qrPayload.trim();
    if (scanned !== expected && scanned !== delivery.order.orderNumber) {
      return jsonError("QR/barcode does not match this order", 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.delivery.update({
        where: { id },
        data: {
          status: "DELIVERED",
          deliveredAt: now,
          deliveryLat: parsed.data.lat,
          deliveryLng: parsed.data.lng,
          qrVerifiedAt: now,
        },
      });
      await tx.order.update({
        where: { id: delivery.orderId },
        data: { status: "DELIVERED" },
      });
      await recordStatusEvent(
        tx,
        id,
        "DELIVERED",
        user.id,
        `Delivered at ${parsed.data.lat.toFixed(5)}, ${parsed.data.lng.toFixed(5)}`
      );
      return tx.delivery.findUnique({
        where: { id },
        include: {
          order: { include: { patient: true, pharmacy: true } },
          events: { orderBy: { createdAt: "asc" } },
        },
      });
    });

    return jsonOk({ delivery: updated });
  });
}
