/*
  Warnings:

  - A unique constraint covering the columns `[passwordResetToken]` on the table `AuthAccount` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "AuthAccount" ADD COLUMN     "passwordResetExpiresAt" TIMESTAMP(3),
ADD COLUMN     "passwordResetToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "AuthAccount_passwordResetToken_key" ON "AuthAccount"("passwordResetToken");
