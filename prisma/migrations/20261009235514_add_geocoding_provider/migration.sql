-- CreateEnum
CREATE TYPE "GeocodingProviderType" AS ENUM ('google', 'mapbox', 'nominatim');

-- CreateTable
CREATE TABLE "GeocodingProvider" (
    "id" TEXT NOT NULL,
    "name" "GeocodingProviderType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeocodingProvider_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GeocodingProvider_name_key" ON "GeocodingProvider"("name");
