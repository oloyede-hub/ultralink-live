ALTER TABLE "WorkspaceMessage" ADD COLUMN "recipientId" UUID;

CREATE INDEX "WorkspaceMessage_recipientId_idx" ON "WorkspaceMessage"("recipientId");

ALTER TABLE "WorkspaceMessage"
ADD CONSTRAINT "WorkspaceMessage_recipientId_fkey"
FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
