-- CreateEnum
CREATE TYPE "Amenity" AS ENUM ('wifi', 'parking', 'pool', 'gym', 'air_conditioning', 'security', 'generator', 'water_heater', 'furnished');

-- AlterTable
ALTER TABLE "Unit" ADD COLUMN     "amenities" "Amenity"[] DEFAULT ARRAY[]::"Amenity"[],
ADD COLUMN     "bathrooms" INTEGER,
ADD COLUMN     "squareFeet" INTEGER;
