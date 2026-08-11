import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export async function POST(req: NextRequest) {
  return withAuth(req, ["DRIVER"], async (user) => {
    const body = await req.json();
    const parsed = locationSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid location");

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLat: parsed.data.lat,
        lastLng: parsed.data.lng,
        lastLocationAt: new Date(),
      },
      select: {
        id: true,
        lastLat: true,
        lastLng: true,
        lastLocationAt: true,
      },
    });

    return jsonOk({ location: updated });
  });
}
