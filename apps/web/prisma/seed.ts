import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.deliveryStatusEvent.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.order.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();
  await prisma.pharmacy.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  const greenleaf = await prisma.pharmacy.create({
    data: {
      name: "Greenleaf Pharmacy",
      addressLine1: "120 Bank Street",
      city: "Ottawa",
      state: "ON",
      postalCode: "K1P 5N2",
      phone: "613-555-0101",
    },
  });

  const riverside = await prisma.pharmacy.create({
    data: {
      name: "Riverside Care Pharmacy",
      addressLine1: "200 Rideau Street",
      city: "Ottawa",
      state: "ON",
      postalCode: "K1N 5Y1",
      phone: "613-555-0202",
    },
  });

  await prisma.user.create({
    data: {
      email: "admin@pdms.demo",
      passwordHash,
      firstName: "Sam",
      lastName: "Admin",
      role: "SUPER_ADMIN",
    },
  });

  await prisma.user.create({
    data: {
      email: "admin@greenleaf.demo",
      passwordHash,
      firstName: "Gina",
      lastName: "Manager",
      role: "PHARMACY_ADMIN",
      pharmacyId: greenleaf.id,
      phone: "613-555-0110",
    },
  });

  const staff = await prisma.user.create({
    data: {
      email: "staff@greenleaf.demo",
      passwordHash,
      firstName: "Pat",
      lastName: "Staff",
      role: "PHARMACY_STAFF",
      pharmacyId: greenleaf.id,
      phone: "613-555-0111",
    },
  });

  await prisma.user.create({
    data: {
      email: "staff@riverside.demo",
      passwordHash,
      firstName: "Riley",
      lastName: "Clerk",
      role: "PHARMACY_STAFF",
      pharmacyId: riverside.id,
    },
  });

  const driver1 = await prisma.user.create({
    data: {
      email: "driver1@greenleaf.demo",
      passwordHash,
      firstName: "Dana",
      lastName: "Driver",
      role: "DRIVER",
      pharmacyId: greenleaf.id,
      phone: "613-555-0140",
      lastLat: 45.4205,
      lastLng: -75.6972,
      lastLocationAt: new Date(),
    },
  });

  await prisma.user.create({
    data: {
      email: "driver2@greenleaf.demo",
      passwordHash,
      firstName: "Chris",
      lastName: "Courier",
      role: "DRIVER",
      pharmacyId: greenleaf.id,
      phone: "613-555-0141",
      lastLat: 45.4110,
      lastLng: -75.6985,
      lastLocationAt: new Date(Date.now() - 10 * 60 * 1000),
    },
  });

  await prisma.user.create({
    data: {
      email: "driver@riverside.demo",
      passwordHash,
      firstName: "Alex",
      lastName: "Runner",
      role: "DRIVER",
      pharmacyId: riverside.id,
      lastLat: 45.4295,
      lastLng: -75.6900,
      lastLocationAt: new Date(),
    },
  });

  const patient = await prisma.patient.create({
    data: {
      pharmacyId: greenleaf.id,
      firstName: "Jordan",
      lastName: "Lee",
      phone: "613-555-1000",
      email: "jordan.lee@example.com",
      addressLine1: "450 Somerset Street West",
      city: "Ottawa",
      state: "ON",
      postalCode: "K1R 5J2",
      notes: "Ring doorbell twice. Leave with caregiver if patient is resting.",
    },
  });

  await prisma.patient.create({
    data: {
      pharmacyId: riverside.id,
      firstName: "Casey",
      lastName: "Nguyen",
      phone: "613-555-2000",
      addressLine1: "12 Echo Drive",
      city: "Ottawa",
      state: "ON",
      postalCode: "K1S 1W6",
      notes: "Call on arrival.",
    },
  });

  const orderNumber = "ORD-DEMO-1001";
  const order = await prisma.order.create({
    data: {
      pharmacyId: greenleaf.id,
      patientId: patient.id,
      createdById: staff.id,
      orderNumber,
      qrPayload: `PDMS:${orderNumber}`,
      instructions: patient.notes,
      addressLine1: patient.addressLine1,
      city: patient.city,
      state: patient.state,
      postalCode: patient.postalCode,
      status: "ASSIGNED",
    },
  });

  const delivery = await prisma.delivery.create({
    data: {
      orderId: order.id,
      driverId: driver1.id,
      status: "ASSIGNED",
      assignedAt: new Date(),
    },
  });

  await prisma.deliveryStatusEvent.createMany({
    data: [
      {
        deliveryId: delivery.id,
        status: "PENDING",
        note: "Order created",
        createdById: staff.id,
      },
      {
        deliveryId: delivery.id,
        status: "ASSIGNED",
        note: "Assigned to Dana Driver",
        createdById: staff.id,
      },
    ],
  });

  console.log("Seed complete.");
  console.log("Demo password for all users: password123");
  console.log("Super admin: admin@pdms.demo");
  console.log("Staff: staff@greenleaf.demo");
  console.log("Driver: driver1@greenleaf.demo");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
