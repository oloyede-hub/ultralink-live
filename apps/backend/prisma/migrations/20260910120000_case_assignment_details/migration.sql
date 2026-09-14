ALTER TABLE "ClinicalCaseAssignment"
ADD COLUMN "role" TEXT NOT NULL DEFAULT 'expert-reviewer',
ADD COLUMN "message" TEXT,
ADD COLUMN "requestId" UUID;
