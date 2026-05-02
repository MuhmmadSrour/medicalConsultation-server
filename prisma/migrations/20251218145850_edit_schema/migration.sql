-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_doctorInfoId_fkey";

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "doctorInfoId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_doctorInfoId_fkey" FOREIGN KEY ("doctorInfoId") REFERENCES "Doctor_info"("id") ON DELETE SET NULL ON UPDATE CASCADE;
