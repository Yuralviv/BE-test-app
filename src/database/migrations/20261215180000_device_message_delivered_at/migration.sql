-- A message stays on the handle poll until the handle reports it was shown.

ALTER TABLE "DeviceMessage"
  ADD COLUMN IF NOT EXISTS "deliveredAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "DeviceMessage_deviceId_undelivered_idx"
  ON "DeviceMessage" ("deviceId", "issuedAt")
  WHERE "deliveredAt" IS NULL;
