import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonOk, withAuth } from "@/lib/api";

export async function GET(req: NextRequest) {
  return withAuth(req, ["DRIVER"], async (user) => {
    const status = req.nextUrl.searchParams.get("status");
    const deliveries = await prisma.delivery.findMany({
      where: {
        driverId: user.id,
        ...(status ? { status: status as never } : {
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
      orderBy: { assignedAt: "desc" },
    });
    return jsonOk({ deliveries });
  });
}
