import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonOk, withAuth } from "@/lib/api";

function estimateMinutes(status: string, queueIndex: number) {
  // Simple local-delivery ETA (no routing API in MVP)
  const base = status === "OUT_FOR_DELIVERY" ? 12 : status === "ASSIGNED" ? 25 : 0;
  if (base === 0) return null;
  return base + queueIndex * 18;
}

export async function GET(req: NextRequest) {
  return withAuth(req, ["DRIVER"], async (user) => {
    const full = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        pharmacy: {
          select: {
            id: true,
            name: true,
            phone: true,
            addressLine1: true,
            city: true,
            state: true,
          },
        },
      },
    });

    const deliveries = await prisma.delivery.findMany({
      where: { driverId: user.id },
      include: {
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
            pharmacy: {
              select: { id: true, name: true, phone: true, city: true },
            },
          },
        },
      },
      orderBy: [{ assignedAt: "desc" }, { createdAt: "desc" }],
    });

    const pharmacyMap = new Map<string, { id: string; name: string; city?: string | null }>();
    if (full?.pharmacy) {
      pharmacyMap.set(full.pharmacy.id, {
        id: full.pharmacy.id,
        name: full.pharmacy.name,
        city: full.pharmacy.city,
      });
    }
    for (const d of deliveries) {
      const p = d.order.pharmacy;
      if (p) pharmacyMap.set(p.id, { id: p.id, name: p.name, city: p.city });
    }

    const active = deliveries.filter((d) =>
      ["ASSIGNED", "OUT_FOR_DELIVERY"].includes(d.status)
    );
    // Stable queue: out-for-delivery first, then by assignedAt ascending
    const queue = [...active].sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === "OUT_FOR_DELIVERY" ? -1 : 1;
      }
      const at = a.assignedAt?.getTime() ?? a.createdAt.getTime();
      const bt = b.assignedAt?.getTime() ?? b.createdAt.getTime();
      return at - bt;
    });
    const queueIndex = new Map(queue.map((d, i) => [d.id, i]));

    const now = Date.now();
    const orders = deliveries.map((d) => {
      const idx = queueIndex.get(d.id);
      const minutes =
        idx === undefined ? null : estimateMinutes(d.status, idx);
      return {
        deliveryId: d.id,
        orderId: d.order.id,
        orderNumber: d.order.orderNumber,
        status: d.status,
        assignedAt: d.assignedAt,
        startedAt: d.startedAt,
        deliveredAt: d.deliveredAt,
        pharmacy: d.order.pharmacy,
        patient: d.order.patient,
        address: {
          addressLine1: d.order.addressLine1,
          city: d.order.city,
          state: d.order.state,
          postalCode: d.order.postalCode,
        },
        estimatedMinutes: minutes,
        estimatedArrivalAt:
          minutes != null ? new Date(now + minutes * 60_000).toISOString() : null,
      };
    });

    const completedCount = deliveries.filter((d) => d.status === "DELIVERED").length;
    const failedCount = deliveries.filter((d) => d.status === "FAILED").length;
    const activeCount = active.length;
    const totalEstimatedMinutes = queue.reduce((sum, d, i) => {
      return sum + (estimateMinutes(d.status, i) || 0);
    }, 0);

    return jsonOk({
      profile: {
        id: user.id,
        firstName: full?.firstName ?? user.firstName,
        lastName: full?.lastName ?? user.lastName,
        email: full?.email ?? user.email,
        phone: full?.phone ?? null,
        homePharmacy: full?.pharmacy
          ? {
              id: full.pharmacy.id,
              name: full.pharmacy.name,
              phone: full.pharmacy.phone,
              addressLine1: full.pharmacy.addressLine1,
              city: full.pharmacy.city,
              state: full.pharmacy.state,
            }
          : null,
      },
      stats: {
        pharmaciesAssigned: pharmacyMap.size,
        activeOrders: activeCount,
        completedOrders: completedCount,
        failedOrders: failedCount,
        totalOrders: deliveries.length,
        totalEstimatedMinutes,
      },
      pharmacies: Array.from(pharmacyMap.values()),
      orders,
    });
  });
}
