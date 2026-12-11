-- AlterEnum
ALTER TYPE "ApplicationStatus" ADD VALUE 'ended';

-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "endedAt" TIMESTAMP(3),
ADD COLUMN     "endedById" TEXT;
