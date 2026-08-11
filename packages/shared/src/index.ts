import { z } from "zod";

export const UserRole = {
  SUPER_ADMIN: "SUPER_ADMIN",
  PHARMACY_ADMIN: "PHARMACY_ADMIN",
  PHARMACY_STAFF: "PHARMACY_STAFF",
  DRIVER: "DRIVER",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const DeliveryStatus = {
  PENDING: "PENDING",
  ASSIGNED: "ASSIGNED",
  OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  DELIVERED: "DELIVERED",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
} as const;

export type DeliveryStatus = (typeof DeliveryStatus)[keyof typeof DeliveryStatus];

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const patientSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(7),
  email: z.string().email().optional().or(z.literal("")),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional().or(z.literal("")),
  city: z.string().min(1),
  state: z.string().min(1),
  postalCode: z.string().min(3),
  notes: z.string().optional().or(z.literal("")),
});

export const orderCreateSchema = z.object({
  patientId: z.string().min(1),
  instructions: z.string().optional().or(z.literal("")),
  addressLine1: z.string().min(1).optional(),
  addressLine2: z.string().optional().or(z.literal("")),
  city: z.string().min(1).optional(),
  state: z.string().min(1).optional(),
  postalCode: z.string().min(3).optional(),
});

export const assignDriverSchema = z.object({
  driverId: z.string().min(1),
});

export const assignDriverBatchSchema = z.object({
  driverId: z.string().min(1),
  orderIds: z.array(z.string().min(1)).min(1),
});

export const pharmacySchema = z.object({
  name: z.string().min(1),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional().or(z.literal("")),
  city: z.string().min(1),
  state: z.string().min(1),
  postalCode: z.string().min(3),
  phone: z.string().min(7),
  active: z.boolean().optional(),
});

export const userCreateSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  role: z.enum([
    "SUPER_ADMIN",
    "PHARMACY_ADMIN",
    "PHARMACY_STAFF",
    "DRIVER",
  ]),
  pharmacyId: z.string().optional().nullable(),
  phone: z.string().optional().or(z.literal("")),
  active: z.boolean().optional(),
});

export const deliveryFailSchema = z.object({
  failureReason: z.string().min(3),
  notes: z.string().max(1000).optional().or(z.literal("")),
  failurePhotoBase64: z.string().max(4_000_000).optional().or(z.literal("")),
});

export const deliveryCompleteSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  qrPayload: z.string().min(1),
  notes: z.string().max(1000).optional().or(z.literal("")),
  signatureName: z.string().max(120).optional().or(z.literal("")),
  proofPhotoBase64: z.string().max(4_000_000).optional().or(z.literal("")),
});

export const STATUS_LABELS: Record<DeliveryStatus, string> = {
  PENDING: "Pending",
  ASSIGNED: "Assigned",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};
