/*
  Warnings:

  - A unique constraint covering the columns `[publicId]` on the table `User` will be added. If there are existing duplicate values, this will fail.
  - The required column `publicId` was added to the `User` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- CreateEnum
CREATE TYPE "StorageProviderType" AS ENUM ('cloudflare_r2', 'aws_s3', 'gcs');

-- CreateEnum
CREATE TYPE "KycDocumentType" AS ENUM ('nin', 'bvn', 'drivers_license', 'international_passport');

-- CreateEnum
CREATE TYPE "KycVerificationStatus" AS ENUM ('pending', 'verified', 'failed');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "publicId" UUID NOT NULL;

-- CreateTable
CREATE TABLE "StorageProvider" (
    "id" UUID NOT NULL,
    "name" "StorageProviderType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageProvider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KycProvider" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KycProvider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KycVerification" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "documentType" "KycDocumentType" NOT NULL,
    "idNumberEnc" TEXT NOT NULL,
    "frontImageKey" TEXT,
    "backImageKey" TEXT,
    "selfieImageKey" TEXT NOT NULL,
    "status" "KycVerificationStatus" NOT NULL DEFAULT 'pending',
    "providerName" TEXT,
    "providerReference" TEXT,
    "failureReason" TEXT,
    "verifiedFullName" TEXT,
    "isNameMatched" BOOLEAN,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KycVerification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StorageProvider_name_key" ON "StorageProvider"("name");

-- CreateIndex
CREATE UNIQUE INDEX "KycProvider_name_key" ON "KycProvider"("name");

-- CreateIndex
CREATE INDEX "KycVerification_userId_idx" ON "KycVerification"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_publicId_key" ON "User"("publicId");

-- AddForeignKey
ALTER TABLE "KycVerification" ADD CONSTRAINT "KycVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
