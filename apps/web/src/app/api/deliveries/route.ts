import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonOk, withAuth } from "@/lib/api";

export async function GET(req: NextRequest) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const pharmacyId = pharmacyScope(
        user,
        req.nextUrl.searchParams.get("pharmacyId")
      );
      const status = req.nextUrl.searchParams.get("status");

      const deliveries = await prisma.delivery.findMany({
        where: {
          ...(status ? { status: status as never } : {}),
          order: pharmacyId ? { pharmacyId } : undefined,
        },
        include: {
          driver: {
            select: { id: true, firstName: true, lastName: true, phone: true },
          },
          order: {
            include: {
              patient: true,
              pharmacy: { select: { id: true, name: true } },
            },
          },
          events: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      });
      return jsonOk({ deliveries });
    }
  );
}
