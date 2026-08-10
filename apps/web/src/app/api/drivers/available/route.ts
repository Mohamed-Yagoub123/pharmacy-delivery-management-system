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

      const drivers = await prisma.user.findMany({
        where: {
          role: "DRIVER",
          active: true,
          pharmacyId: pharmacyId || undefined,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
          pharmacyId: true,
          deliveries: {
            where: { status: "OUT_FOR_DELIVERY" },
            select: { id: true },
          },
        },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      });

      return jsonOk({
        drivers: drivers.map((d) => ({
          id: d.id,
          firstName: d.firstName,
          lastName: d.lastName,
          phone: d.phone,
          email: d.email,
          pharmacyId: d.pharmacyId,
          available: d.deliveries.length === 0,
        })),
      });
    }
  );
}
