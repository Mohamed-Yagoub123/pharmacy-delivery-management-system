import { DeliveryStatus, Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function recordStatusEvent(
  tx: Prisma.TransactionClient | typeof prisma,
  deliveryId: string,
  status: DeliveryStatus,
  createdById?: string | null,
  note?: string
) {
  await tx.deliveryStatusEvent.create({
    data: {
      deliveryId,
      status,
      createdById: createdById ?? undefined,
      note,
    },
  });
}

export async function isDriverAvailable(driverId: string, pharmacyId: string) {
  const driver = await prisma.user.findFirst({
    where: {
      id: driverId,
      role: "DRIVER",
      active: true,
      pharmacyId,
    },
  });
  if (!driver) return { ok: false as const, reason: "Driver not found" };

  const busy = await prisma.delivery.findFirst({
    where: {
      driverId,
      status: "OUT_FOR_DELIVERY",
    },
  });
  if (busy) return { ok: false as const, reason: "Driver is currently on a delivery" };

  return { ok: true as const, driver };
}
