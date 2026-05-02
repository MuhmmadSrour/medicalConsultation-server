/*
  Warnings:

  - You are about to drop the column `constant_type` on the `constants` table. All the data in the column will be lost.
  - You are about to drop the column `name_constant` on the `constants` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[key,value]` on the table `constants` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `key` to the `constants` table without a default value. This is not possible if the table is not empty.
  - Added the required column `value` to the `constants` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "constants_constant_type_name_constant_key";

-- AlterTable
ALTER TABLE "constants" DROP COLUMN "constant_type",
DROP COLUMN "name_constant",
ADD COLUMN     "key" TEXT NOT NULL,
ADD COLUMN     "value" TEXT NOT NULL;

-- DropEnum
DROP TYPE "constantType";

-- CreateIndex
CREATE UNIQUE INDEX "constants_key_value_key" ON "constants"("key", "value");
