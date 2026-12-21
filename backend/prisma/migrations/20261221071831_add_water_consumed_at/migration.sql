BEGIN;

-- Add consumption timestamp
ALTER TABLE "WaterRecord"
ADD COLUMN "consumedAt" TIMESTAMP(3);

-- Preserve historical consumption timestamps
UPDATE "WaterRecord"
SET "consumedAt" = "createdAt";

-- Set constraints and default value
ALTER TABLE "WaterRecord"
ALTER COLUMN "consumedAt" SET NOT NULL,
ALTER COLUMN "consumedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- Create index
CREATE INDEX "WaterRecord_userId_consumedAt_idx"
ON "WaterRecord"("userId", "consumedAt");

COMMIT;