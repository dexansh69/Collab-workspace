/*
  Warnings:

  - You are about to drop the column `lastIncludedSequence` on the `DocumentSnapshot` table. All the data in the column will be lost.
  - The primary key for the `DocumentUpdate` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `sequence` on the `DocumentUpdate` table. All the data in the column will be lost.
  - The `id` column on the `DocumentUpdate` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `content` on the `DocumentVersion` table. All the data in the column will be lost.
  - You are about to drop the column `emailVerifiedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `DocumentMember` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `lastUpdateId` to the `DocumentSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lastUpdateId` to the `DocumentVersion` table without a default value. This is not possible if the table is not empty.
  - Added the required column `state` to the `DocumentVersion` table without a default value. This is not possible if the table is not empty.
  - Made the column `username` on table `User` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "DocumentMember" DROP CONSTRAINT "DocumentMember_documentId_fkey";

-- DropForeignKey
ALTER TABLE "DocumentMember" DROP CONSTRAINT "DocumentMember_userId_fkey";

-- DropIndex
DROP INDEX "DocumentUpdate_documentId_createdAt_idx";

-- DropIndex
DROP INDEX "DocumentUpdate_documentId_sequence_key";

-- DropIndex
DROP INDEX "DocumentVersion_documentId_createdAt_idx";

-- AlterTable
ALTER TABLE "DocumentSnapshot" DROP COLUMN "lastIncludedSequence",
ADD COLUMN     "lastUpdateId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "DocumentUpdate" DROP CONSTRAINT "DocumentUpdate_pkey",
DROP COLUMN "sequence",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
ADD CONSTRAINT "DocumentUpdate_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "DocumentVersion" DROP COLUMN "content",
ADD COLUMN     "lastUpdateId" BIGINT NOT NULL,
ADD COLUMN     "state" BYTEA NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "emailVerifiedAt",
ALTER COLUMN "username" SET NOT NULL;

-- DropTable
DROP TABLE "DocumentMember";

-- DropEnum
DROP TYPE "DocumentRole";

-- CreateIndex
CREATE INDEX "DocumentUpdate_documentId_id_idx" ON "DocumentUpdate"("documentId", "id");
