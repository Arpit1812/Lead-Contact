CREATE TABLE IF NOT EXISTS "CampaignStep" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "campaignId" TEXT NOT NULL REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "stepNumber" INTEGER NOT NULL,
  "delayDays" INTEGER NOT NULL DEFAULT 0,
  "channel" TEXT NOT NULL DEFAULT 'email',
  "templateId" TEXT REFERENCES "Template"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "config" JSONB,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "CampaignStep_campaignId_stepNumber_key" UNIQUE ("campaignId", "stepNumber")
);
CREATE INDEX IF NOT EXISTS "CampaignStep_campaignId_idx" ON "CampaignStep"("campaignId");

CREATE TABLE IF NOT EXISTS "ContactEnrollment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "campaignId" TEXT NOT NULL REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "contactId" TEXT NOT NULL REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "currentStep" INTEGER NOT NULL DEFAULT 1,
  "nextStepAt" TIMESTAMPTZ,
  "gmailThreadId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "exitedAt" TIMESTAMPTZ,
  "exitReason" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "ContactEnrollment_campaignId_contactId_key" UNIQUE ("campaignId", "contactId")
);
CREATE INDEX IF NOT EXISTS "ContactEnrollment_status_nextStepAt_idx" ON "ContactEnrollment"("status", "nextStepAt");
CREATE INDEX IF NOT EXISTS "ContactEnrollment_campaignId_idx" ON "ContactEnrollment"("campaignId");

ALTER TABLE "EmailLog" ADD COLUMN IF NOT EXISTS "stepNumber" INTEGER;
ALTER TABLE "EmailLog" ADD COLUMN IF NOT EXISTS "enrollmentId" TEXT;
