import { NextRequest } from "next/server";
import { userCreateSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { hashPassword, pharmacyScope } from "@/lib/auth";
import { jsonError, jsonOk, withAuth } from "@/lib/api";

export async function GET(req: NextRequest) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    const role = req.nextUrl.searchParams.get("role");
    const pharmacyId = pharmacyScope(
      user,
      req.nextUrl.searchParams.get("pharmacyId")
    );

    const users = await prisma.user.findMany({
      where: {
        ...(pharmacyId ? { pharmacyId } : {}),
        ...(role ? { role: role as never } : {}),
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        active: true,
        pharmacyId: true,
        pharmacy: { select: { id: true, name: true } },
        createdAt: true,
      },
    });
    return jsonOk({ users });
  });
}

export async function POST(req: NextRequest) {
  return withAuth(req, ["SUPER_ADMIN", "PHARMACY_ADMIN"], async (user) => {
    const body = await req.json();
    const parsed = userCreateSchema.safeParse(body);
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid data");

    // Only super admins manage driver accounts
    if (parsed.data.role === "DRIVER") {
      if (user.role !== "SUPER_ADMIN") {
        return jsonError("Only a super admin can add drivers", 403);
      }
    }

    if (user.role === "PHARMACY_ADMIN") {
      if (parsed.data.role === "SUPER_ADMIN" || parsed.data.role === "DRIVER") {
        return jsonError("Forbidden", 403);
      }
      parsed.data.pharmacyId = user.pharmacyId;
    }

    if (user.role === "PHARMACY_STAFF") {
      return jsonError("Only an admin can create accounts", 403);
    }

    if (parsed.data.role !== "SUPER_ADMIN" && !parsed.data.pharmacyId) {
      return jsonError("pharmacyId is required for this role");
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        passwordHash,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        phone: parsed.data.phone || null,
        role: parsed.data.role,
        pharmacyId:
          parsed.data.role === "SUPER_ADMIN" ? null : parsed.data.pharmacyId,
        active: parsed.data.active ?? true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        active: true,
        pharmacyId: true,
      },
    });
    return jsonOk({ user: created }, { status: 201 });
  });
}
