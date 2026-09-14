ALTER TYPE "Modality" ADD VALUE IF NOT EXISTS 'XRAY';
ALTER TYPE "Modality" ADD VALUE IF NOT EXISTS 'CT';
ALTER TYPE "Modality" ADD VALUE IF NOT EXISTS 'MRI';
ALTER TYPE "Modality" ADD VALUE IF NOT EXISTS 'OTHER';

ALTER TABLE "ClinicalCase"
  ADD COLUMN "reference" TEXT,
  ADD COLUMN "creationRequestId" UUID,
  ADD COLUMN "study" TEXT,
  ADD COLUMN "bodyRegion" TEXT,
  ADD COLUMN "laterality" TEXT,
  ADD COLUMN "reason" TEXT,
  ADD COLUMN "clinicalQuestion" TEXT,
  ADD COLUMN "relevantFindings" TEXT,
  ADD COLUMN "attachmentNote" TEXT;

CREATE UNIQUE INDEX "ClinicalCase_reference_key" ON "ClinicalCase"("reference");
CREATE UNIQUE INDEX "ClinicalCase_creationRequestId_key" ON "ClinicalCase"("creationRequestId");

