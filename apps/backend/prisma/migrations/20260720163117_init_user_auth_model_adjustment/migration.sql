/*
  Warnings:

  - You are about to drop the column `googleId` on the `AuthAccount` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[providerAccountId]` on the table `AuthAccount` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "AuthAccount_googleId_key";

-- AlterTable
ALTER TABLE "AuthAccount" DROP COLUMN "googleId",
ADD COLUMN     "providerAccountId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "AuthAccount_providerAccountId_key" ON "AuthAccount"("providerAccountId");
