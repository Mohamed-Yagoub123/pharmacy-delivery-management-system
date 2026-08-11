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

export async function assignOrderToDriver(
  tx: Prisma.TransactionClient,
  opts: {
    orderId: string;
    deliveryId: string;
    driverId: string;
    actorId: string;
    driverFirstName: string;
    driverLastName: string;
  }
) {
  await tx.delivery.update({
    where: { id: opts.deliveryId },
    data: {
      driverId: opts.driverId,
      status: "ASSIGNED",
      assignedAt: new Date(),
      failureReason: null,
    },
  });
  await tx.order.update({
    where: { id: opts.orderId },
    data: { status: "ASSIGNED" },
  });
  await recordStatusEvent(
    tx,
    opts.deliveryId,
    "ASSIGNED",
    opts.actorId,
    `Assigned to driver ${opts.driverFirstName} ${opts.driverLastName}`
  );
}
