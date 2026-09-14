CREATE TYPE "CollaborationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED');
CREATE TABLE "ScheduledCollaboration" (
"id" UUID NOT NULL, "clientRequestId" UUID NOT NULL, "clinicalCaseId" UUID NOT NULL,
"requesterMemberId" UUID NOT NULL, "expertMemberId" UUID NOT NULL,
"startsAt" TIMESTAMP(3) NOT NULL, "endsAt" TIMESTAMP(3) NOT NULL,
"timezone" TEXT NOT NULL DEFAULT 'Africa/Lagos', "message" TEXT NOT NULL DEFAULT '',
"status" "CollaborationStatus" NOT NULL DEFAULT 'PENDING',
"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "respondedAt" TIMESTAMP(3),
"reminderSentAt" TIMESTAMP(3), "liveSessionId" UUID,
CONSTRAINT "ScheduledCollaboration_pkey" PRIMARY KEY ("id"),
CONSTRAINT "ScheduledCollaboration_clinicalCaseId_fkey" FOREIGN KEY ("clinicalCaseId") REFERENCES "ClinicalCase"("id") ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT "ScheduledCollaboration_requesterMemberId_fkey" FOREIGN KEY ("requesterMemberId") REFERENCES "WorkspaceMember"("id") ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT "ScheduledCollaboration_expertMemberId_fkey" FOREIGN KEY ("expertMemberId") REFERENCES "WorkspaceMember"("id") ON DELETE CASCADE ON UPDATE CASCADE,
CONSTRAINT "ScheduledCollaboration_liveSessionId_fkey" FOREIGN KEY ("liveSessionId") REFERENCES "LiveSession"("id") ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT "ScheduledCollaboration_positive_duration" CHECK ("endsAt" > "startsAt")
);
CREATE UNIQUE INDEX "ScheduledCollaboration_clientRequestId_key" ON "ScheduledCollaboration"("clientRequestId");
CREATE UNIQUE INDEX "ScheduledCollaboration_liveSessionId_key" ON "ScheduledCollaboration"("liveSessionId");
CREATE INDEX "ScheduledCollaboration_expertMemberId_status_startsAt_idx" ON "ScheduledCollaboration"("expertMemberId", "status", "startsAt");
CREATE INDEX "ScheduledCollaboration_requesterMemberId_status_startsAt_idx" ON "ScheduledCollaboration"("requesterMemberId", "status", "startsAt");
CREATE INDEX "ScheduledCollaboration_clinicalCaseId_startsAt_idx" ON "ScheduledCollaboration"("clinicalCaseId", "startsAt");
CREATE INDEX "ScheduledCollaboration_status_startsAt_reminderSentAt_idx" ON "ScheduledCollaboration"("status", "startsAt", "reminderSentAt");
