-- Add email column to Provider (tracks which Gmail address is connected)
ALTER TABLE "Provider" ADD COLUMN IF NOT EXISTS "email" TEXT NOT NULL DEFAULT '';

-- Drop old unique index and replace with (userId, name, email) to allow multiple accounts per provider type
DROP INDEX IF EXISTS "Provider_userId_name_key";
CREATE UNIQUE INDEX IF NOT EXISTS "Provider_userId_name_email_key" ON "Provider"("userId", "name", "email");

-- Add providerId FK on Campaign so each campaign knows which Gmail account to use
ALTER TABLE "Campaign" ADD COLUMN IF NOT EXISTS "providerId" TEXT;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_providerId_fkey"
  FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON DELETE SET NULL ON UPDATE CASCADE;
