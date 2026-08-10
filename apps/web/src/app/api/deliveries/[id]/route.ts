import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF", "DRIVER"],
    async (user) => {
      const { id } = await ctx.params;
      const delivery = await prisma.delivery.findUnique({
        where: { id },
        include: {
          driver: {
            select: { id: true, firstName: true, lastName: true, phone: true },
          },
          order: {
            include: {
              patient: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
              pharmacy: { select: { id: true, name: true, phone: true } },
            },
          },
          events: { orderBy: { createdAt: "asc" } },
        },
      });
      if (!delivery) return jsonError("Delivery not found", 404);

      if (user.role === "DRIVER") {
        if (delivery.driverId !== user.id) return jsonError("Forbidden", 403);
      } else {
        pharmacyScope(user, delivery.order.pharmacyId);
      }

      return jsonOk({ delivery });
    }
  );
}
