
-- Add avatar URL field
ALTER TABLE "User"
ADD COLUMN "avatarUrl" TEXT;

-- Initialize daily norm for existing users
UPDATE "User"
SET "dailyNorm" = 2000
WHERE "dailyNorm" IS NULL;

-- Set default daily norm
ALTER TABLE "User"
ALTER COLUMN "dailyNorm" SET DEFAULT 2000;

-- Make daily norm required
ALTER TABLE "User"
ALTER COLUMN "dailyNorm" SET NOT NULL;
