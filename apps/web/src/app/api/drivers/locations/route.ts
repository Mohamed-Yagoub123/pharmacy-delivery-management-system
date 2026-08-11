import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonOk, withAuth } from "@/lib/api";

export async function GET(req: NextRequest) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    const pharmacyId = pharmacyScope(
      user,
      req.nextUrl.searchParams.get("pharmacyId")
    );

    const drivers = await prisma.user.findMany({
      where: {
        role: "DRIVER",
        active: true,
        ...(pharmacyId ? { pharmacyId } : {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        pharmacyId: true,
        lastLat: true,
        lastLng: true,
        lastLocationAt: true,
        pharmacy: { select: { id: true, name: true } },
        deliveries: {
          where: { status: { in: ["ASSIGNED", "OUT_FOR_DELIVERY"] } },
          select: {
            id: true,
            status: true,
            order: { select: { orderNumber: true } },
          },
          take: 1,
          orderBy: { updatedAt: "desc" },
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
        pharmacyId: d.pharmacyId,
        pharmacyName: d.pharmacy?.name ?? null,
        lat: d.lastLat,
        lng: d.lastLng,
        lastLocationAt: d.lastLocationAt,
        currentDelivery: d.deliveries[0]
          ? {
              id: d.deliveries[0].id,
              status: d.deliveries[0].status,
              orderNumber: d.deliveries[0].order.orderNumber,
            }
          : null,
        online:
          !!d.lastLocationAt &&
          Date.now() - new Date(d.lastLocationAt).getTime() < 2 * 60 * 1000,
      })),
    });
  });
}
