-- AlterTable
ALTER TABLE "Delivery" ADD COLUMN IF NOT EXISTS "proofPhotoUrl" TEXT;
ALTER TABLE "Delivery" ADD COLUMN IF NOT EXISTS "signatureName" TEXT;
ALTER TABLE "Delivery" ADD COLUMN IF NOT EXISTS "completionNotes" TEXT;
ALTER TABLE "Delivery" ADD COLUMN IF NOT EXISTS "failurePhotoUrl" TEXT;
