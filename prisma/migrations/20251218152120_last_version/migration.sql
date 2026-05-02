/*
  Warnings:

  - You are about to drop the column `doctorInfoId` on the `Doctor_Verification` table. All the data in the column will be lost.
  - You are about to drop the column `verificationId` on the `identity_documents` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Doctor_Verification_doctorInfoId_key";

-- AlterTable
ALTER TABLE "Doctor_Verification" DROP COLUMN "doctorInfoId";

-- AlterTable
ALTER TABLE "identity_documents" DROP COLUMN "verificationId";
