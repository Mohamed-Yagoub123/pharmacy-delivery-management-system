import { NextRequest } from "next/server";
import { pharmacySchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

export async function GET(req: NextRequest) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    if (user.role === "SUPER_ADMIN") {
      const pharmacies = await prisma.pharmacy.findMany({
        orderBy: { name: "asc" },
      });
      return jsonOk({ pharmacies });
    }
    const pharmacies = await prisma.pharmacy.findMany({
      where: { id: user.pharmacyId ?? undefined },
    });
    return jsonOk({ pharmacies });
  });
}

export async function POST(req: NextRequest) {
  return withAuth(req, ["SUPER_ADMIN"], async () => {
    const body = await req.json();
    const parsed = pharmacySchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid data");

    const pharmacy = await prisma.pharmacy.create({
      data: {
        name: parsed.data.name,
        addressLine1: parsed.data.addressLine1,
        addressLine2: parsed.data.addressLine2 || null,
        city: parsed.data.city,
        state: parsed.data.state,
        postalCode: parsed.data.postalCode,
        phone: parsed.data.phone,
        active: parsed.data.active ?? true,
      },
    });
    return jsonOk({ pharmacy }, { status: 201 });
  });
}
