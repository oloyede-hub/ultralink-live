ALTER TYPE "AuditAction" ADD VALUE IF NOT EXISTS 'LIVE_SESSION_EVENT';
ALTER TABLE "ClinicalCaseAttachment" ADD COLUMN "liveSessionId" UUID, ADD COLUMN "captureRequestId" UUID, ADD COLUMN "captureMetadata" JSONB;
CREATE UNIQUE INDEX "ClinicalCaseAttachment_captureRequestId_key" ON "ClinicalCaseAttachment"("captureRequestId");
ALTER TABLE "ClinicalCaseAttachment" ADD CONSTRAINT "ClinicalCaseAttachment_liveSessionId_fkey" FOREIGN KEY ("liveSessionId") REFERENCES "LiveSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TABLE "LiveCameraPairing" (
 "id" UUID NOT NULL, "liveSessionId" UUID NOT NULL, "createdById" UUID NOT NULL,
 "tokenHash" TEXT NOT NULL, "credentialHash" TEXT, "expiresAt" TIMESTAMP(3) NOT NULL,
 "credentialExpiresAt" TIMESTAMP(3), "redeemedAt" TIMESTAMP(3), "revokedAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "LiveCameraPairing_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LiveCameraPairing_tokenHash_key" ON "LiveCameraPairing"("tokenHash");
CREATE UNIQUE INDEX "LiveCameraPairing_credentialHash_key" ON "LiveCameraPairing"("credentialHash");
CREATE INDEX "LiveCameraPairing_liveSessionId_revokedAt_idx" ON "LiveCameraPairing"("liveSessionId","revokedAt");
ALTER TABLE "LiveCameraPairing" ADD CONSTRAINT "LiveCameraPairing_liveSessionId_fkey" FOREIGN KEY ("liveSessionId") REFERENCES "LiveSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
