import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonOk, withAuth } from "@/lib/api";

function estimateMinutes(status: string, queueIndex: number) {
  const base = status === "OUT_FOR_DELIVERY" ? 12 : status === "ASSIGNED" ? 25 : 0;
  if (base === 0) return null;
  return base + queueIndex * 18;
}

export async function GET(req: NextRequest) {
  return withAuth(req, ["DRIVER"], async (user) => {
    const status = req.nextUrl.searchParams.get("status");
    const deliveries = await prisma.delivery.findMany({
      where: {
        driverId: user.id,
        ...(status
          ? { status: status as never }
          : {
              status: { in: ["ASSIGNED", "OUT_FOR_DELIVERY"] },
            }),
      },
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
            pharmacy: { select: { id: true, name: true, phone: true } },
          },
        },
        events: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { assignedAt: "asc" },
    });

    const now = Date.now();
    const enriched = deliveries.map((d, index) => {
      const minutes = estimateMinutes(d.status, index);
      return {
        ...d,
        estimatedMinutes: minutes,
        estimatedArrivalAt:
          minutes != null ? new Date(now + minutes * 60_000).toISOString() : null,
      };
    });

    return jsonOk({ deliveries: enriched });
  });
}

