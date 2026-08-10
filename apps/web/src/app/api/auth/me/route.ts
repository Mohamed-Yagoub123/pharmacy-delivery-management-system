import { NextRequest } from "next/server";
import { withAuth, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  return withAuth(req, null, async (user) => {
    const full = await prisma.user.findUnique({
      where: { id: user.id },
      include: { pharmacy: true },
    });
    return jsonOk({
      user: {
        ...user,
        pharmacy: full?.pharmacy
          ? { id: full.pharmacy.id, name: full.pharmacy.name }
          : null,
      },
    });
  });
}
