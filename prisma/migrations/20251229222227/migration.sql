-- DropForeignKey
ALTER TABLE "user_notification" DROP CONSTRAINT "user_notification_userId_fkey";

-- AlterTable
ALTER TABLE "user_notification" ALTER COLUMN "userId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "user_notification" ADD CONSTRAINT "user_notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
