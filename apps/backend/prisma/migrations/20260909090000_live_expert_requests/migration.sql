ALTER TYPE "LiveProvider" ADD VALUE IF NOT EXISTS 'TEXT';
DROP INDEX IF EXISTS "LiveSession_clinicalCaseId_key";
CREATE INDEX "LiveSession_clinicalCaseId_idx" ON "LiveSession"("clinicalCaseId");
ALTER TABLE "ClinicalCaseMessage" ADD COLUMN "liveSessionId" UUID;
ALTER TABLE "ClinicalCaseMessage" ADD CONSTRAINT "ClinicalCaseMessage_liveSessionId_fkey" FOREIGN KEY ("liveSessionId") REFERENCES "LiveSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "ClinicalCaseMessage_liveSessionId_createdAt_idx" ON "ClinicalCaseMessage"("liveSessionId", "createdAt");

CREATE TYPE "LiveExpertRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED');
CREATE TABLE "LiveExpertRequest" (
  "id" UUID NOT NULL,
  "clientRequestId" UUID NOT NULL,
  "clinicalCaseId" UUID NOT NULL,
  "requesterMemberId" UUID NOT NULL,
  "expertMemberId" UUID NOT NULL,
  "expertise" TEXT NOT NULL,
  "requestType" TEXT NOT NULL,
  "message" TEXT NOT NULL DEFAULT '',
  "status" "LiveExpertRequestStatus" NOT NULL DEFAULT 'PENDING',
  "liveSessionId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "respondedAt" TIMESTAMP(3),
  CONSTRAINT "LiveExpertRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LiveExpertRequest_clinicalCaseId_fkey" FOREIGN KEY ("clinicalCaseId") REFERENCES "ClinicalCase"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "LiveExpertRequest_requesterMemberId_fkey" FOREIGN KEY ("requesterMemberId") REFERENCES "WorkspaceMember"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "LiveExpertRequest_expertMemberId_fkey" FOREIGN KEY ("expertMemberId") REFERENCES "WorkspaceMember"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "LiveExpertRequest_liveSessionId_fkey" FOREIGN KEY ("liveSessionId") REFERENCES "LiveSession"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LiveExpertRequest_clientRequestId_key" ON "LiveExpertRequest"("clientRequestId");
CREATE INDEX "LiveExpertRequest_clinicalCaseId_status_idx" ON "LiveExpertRequest"("clinicalCaseId", "status");
CREATE INDEX "LiveExpertRequest_expertMemberId_status_idx" ON "LiveExpertRequest"("expertMemberId", "status");
CREATE UNIQUE INDEX "LiveExpertRequest_one_pending_case" ON "LiveExpertRequest"("clinicalCaseId") WHERE "status" = 'PENDING';
