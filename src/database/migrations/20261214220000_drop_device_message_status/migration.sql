-- Messages no longer have a delivery status.

DROP INDEX IF EXISTS "DeviceMessage_deviceId_status_idx";

ALTER TABLE "DeviceMessage" DROP COLUMN IF EXISTS status;
ALTER TABLE "DeviceMessage" DROP COLUMN IF EXISTS "resolvedAt";
ALTER TABLE "DeviceMessage" DROP COLUMN IF EXISTS "failureReason";

DROP TYPE IF EXISTS "DeviceMessageStatus";
