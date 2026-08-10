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
      const order = await prisma.order.findUnique({
        where: { id },
        include: {
          patient: true,
          pharmacy: true,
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
      if (!order) return jsonError("Order not found", 404);

      if (user.role === "DRIVER") {
        if (order.delivery?.driverId !== user.id) {
          return jsonError("Forbidden", 403);
        }
      } else {
        pharmacyScope(user, order.pharmacyId);
      }

      return jsonOk({ order });
    }
  );
}
