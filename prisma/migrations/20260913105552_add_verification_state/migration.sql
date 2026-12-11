/*
  Warnings:

  - The `verificationState` column on the `User` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "VerificationType" AS ENUM ('email', 'phone', 'kyc');

-- AlterTable
ALTER TABLE "User" DROP COLUMN "verificationState",
ADD COLUMN     "verificationState" "VerificationType"[] DEFAULT ARRAY[]::"VerificationType"[];
