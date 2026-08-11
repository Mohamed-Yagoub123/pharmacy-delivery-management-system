import { NextRequest } from "next/server";
import { deliveryFailSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { recordStatusEvent } from "@/lib/delivery";
import { saveProofImage } from "@/lib/proof";
import { publishRealtime } from "@/lib/realtime";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["DRIVER", "PHARMACY_ADMIN", "PHARMACY_STAFF", "SUPER_ADMIN"],
    async (user) => {
      const { id } = await ctx.params;
      const body = await req.json();
      const parsed = deliveryFailSchema.safeParse(body);
      if (!parsed.success) return jsonError("failureReason required");

      const delivery = await prisma.delivery.findUnique({
        where: { id },
        include: { order: true },
      });
      if (!delivery) return jsonError("Delivery not found", 404);

      if (user.role === "DRIVER" && delivery.driverId !== user.id) {
        return jsonError("Forbidden", 403);
      }

      if (["DELIVERED", "CANCELLED"].includes(delivery.status)) {
        return jsonError("Cannot fail a completed delivery");
      }

      let failurePhotoUrl: string | null = null;
      if (parsed.data.failurePhotoBase64?.trim()) {
        try {
          failurePhotoUrl = await saveProofImage(
            id,
            "fail",
            parsed.data.failurePhotoBase64
          );
        } catch (err) {
          return jsonError(err instanceof Error ? err.message : "Invalid photo");
        }
      }

      const notes = parsed.data.notes?.trim();
      const reason = parsed.data.failureReason.trim();

      const updated = await prisma.$transaction(async (tx) => {
        await tx.delivery.update({
          where: { id },
          data: {
            status: "FAILED",
            failureReason: reason,
            failurePhotoUrl,
            completionNotes: notes || null,
          },
        });
        await tx.order.update({
          where: { id: delivery.orderId },
          data: { status: "FAILED" },
        });
        await recordStatusEvent(
          tx,
          id,
          "FAILED",
          user.id,
          notes ? `${reason} · ${notes}` : reason
        );
        return tx.delivery.findUnique({
          where: { id },
          include: {
            order: { include: { patient: true } },
            events: { orderBy: { createdAt: "asc" } },
          },
        });
      });

      publishRealtime("deliveries", delivery.order.pharmacyId);
      publishRealtime("orders", delivery.order.pharmacyId);
      return jsonOk({ delivery: updated });
    }
  );
}
