import { NextRequest } from "next/server";
import { orderCreateSchema } from "@pdms/shared";
import { prisma } from "@/lib/prisma";
import { pharmacyScope } from "@/lib/auth";
import { generateOrderNumber, jsonError, jsonOk, withAuth } from "@/lib/api";
import { recordStatusEvent } from "@/lib/delivery";

export async function GET(req: NextRequest) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const pharmacyId = pharmacyScope(
        user,
        req.nextUrl.searchParams.get("pharmacyId")
      );
      const status = req.nextUrl.searchParams.get("status");

      const orders = await prisma.order.findMany({
        where: {
          pharmacyId: pharmacyId || undefined,
          ...(status ? { status: status as never } : {}),
        },
        include: {
          patient: true,
          delivery: {
            include: {
              driver: {
                select: { id: true, firstName: true, lastName: true, phone: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return jsonOk({ orders });
    }
  );
}

export async function POST(req: NextRequest) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "PHARMACY_ADMIN", "PHARMACY_STAFF"],
    async (user) => {
      const body = await req.json();
      const parsed = orderCreateSchema.safeParse(body);
      if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Invalid data");

      const patient = await prisma.patient.findUnique({
        where: { id: parsed.data.patientId },
      });
      if (!patient || !patient.active) return jsonError("Patient not found", 404);
      const pharmacyId = pharmacyScope(user, patient.pharmacyId);

      const orderNumber = generateOrderNumber();
      const qrPayload = `PDMS:${orderNumber}`;

      const order = await prisma.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            pharmacyId: pharmacyId!,
            patientId: patient.id,
            createdById: user.id,
            orderNumber,
            qrPayload,
            instructions: parsed.data.instructions || null,
            addressLine1: parsed.data.addressLine1 || patient.addressLine1,
            addressLine2:
              parsed.data.addressLine2 !== undefined
                ? parsed.data.addressLine2 || null
                : patient.addressLine2,
            city: parsed.data.city || patient.city,
            state: parsed.data.state || patient.state,
            postalCode: parsed.data.postalCode || patient.postalCode,
            status: "PENDING",
          },
        });

        const delivery = await tx.delivery.create({
          data: {
            orderId: created.id,
            status: "PENDING",
          },
        });

        await recordStatusEvent(tx, delivery.id, "PENDING", user.id, "Order created");

        return tx.order.findUnique({
          where: { id: created.id },
          include: {
            patient: true,
            delivery: true,
          },
        });
      });

      return jsonOk({ order }, { status: 201 });
    }
  );
}
