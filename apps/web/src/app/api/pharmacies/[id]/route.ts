import { NextRequest } from "next/server";
import { pharmacySchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return withAuth(req, ["SUPER_ADMIN"], async () => {
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = pharmacySchema.partial().safeParse(body);
    if (!parsed.success) return jsonError("Invalid data");

    const pharmacy = await prisma.pharmacy.update({
      where: { id },
      data: {
        ...parsed.data,
        addressLine2: parsed.data.addressLine2 || null,
      },
    });
    return jsonOk({ pharmacy });
  });
}
