-- Text messages sent from the CRM portal to a handle.

DO $$ BEGIN
  CREATE TYPE "DeviceMessageStatus" AS ENUM ('pending', 'confirmed', 'failed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "DeviceMessage" (
  id SERIAL PRIMARY KEY,
  "deviceId" INTEGER NOT NULL,
  text TEXT NOT NULL,
  status "DeviceMessageStatus" NOT NULL DEFAULT 'pending',
  "issuedById" TEXT,
  "issuedByEmail" TEXT NOT NULL,
  "issuedByName" TEXT NOT NULL,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  "failureReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeviceMessage_deviceId_fkey"
    FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE,
  CONSTRAINT "DeviceMessage_issuedById_fkey"
    FOREIGN KEY ("issuedById") REFERENCES "User"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "DeviceMessage_deviceId_status_idx"
  ON "DeviceMessage" ("deviceId", status);

CREATE INDEX IF NOT EXISTS "DeviceMessage_deviceId_issuedAt_idx"
  ON "DeviceMessage" ("deviceId", "issuedAt" DESC);
