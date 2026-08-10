import { NextRequest } from "next/server";
import { patientSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

export async function GET(req: NextRequest) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const pharmacyId = pharmacyScope(
        user,
        req.nextUrl.searchParams.get("pharmacyId")
      );
      const q = req.nextUrl.searchParams.get("q")?.trim();

      const patients = await prisma.patient.findMany({
        where: {
          pharmacyId: pharmacyId || undefined,
          active: true,
          ...(q
            ? {
                OR: [
                  { firstName: { contains: q, mode: "insensitive" } },
                  { lastName: { contains: q, mode: "insensitive" } },
                  { phone: { contains: q } },
                ],
              }
            : {}),
        },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      });
      return jsonOk({ patients });
    }
  );
}

export async function POST(req: NextRequest) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const body = await req.json();
      const parsed = patientSchema.safeParse(body);
      if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid data");

      const pharmacyId = pharmacyScope(user, body.pharmacyId);
      if (!pharmacyId) return jsonError("pharmacyId required");

      const patient = await prisma.patient.create({
        data: {
          pharmacyId,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          phone: parsed.data.phone,
          email: parsed.data.email || null,
          addressLine1: parsed.data.addressLine1,
          addressLine2: parsed.data.addressLine2 || null,
          city: parsed.data.city,
          state: parsed.data.state,
          postalCode: parsed.data.postalCode,
          notes: parsed.data.notes || null,
        },
      });
      return jsonOk({ patient }, { status: 201 });
    }
  );
}
