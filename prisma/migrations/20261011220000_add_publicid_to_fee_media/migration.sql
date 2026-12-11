-- Add as nullable first — publicId is populated by Prisma's ulid(), not a DB default,
-- so a plain ADD COLUMN NOT NULL fails against existing rows.
ALTER TABLE "ListingFee" ADD COLUMN "publicId" TEXT;
ALTER TABLE "ListingMedia" ADD COLUMN "publicId" TEXT;

-- Backfill existing rows (just needs to be unique, not a "real" ulid format).
UPDATE "ListingFee" SET "publicId" = gen_random_uuid()::text WHERE "publicId" IS NULL;
UPDATE "ListingMedia" SET "publicId" = gen_random_uuid()::text WHERE "publicId" IS NULL;

-- Now safe to lock it down.
ALTER TABLE "ListingFee" ALTER COLUMN "publicId" SET NOT NULL;
ALTER TABLE "ListingMedia" ALTER COLUMN "publicId" SET NOT NULL;

CREATE UNIQUE INDEX "ListingFee_publicId_key" ON "ListingFee"("publicId");
CREATE UNIQUE INDEX "ListingMedia_publicId_key" ON "ListingMedia"("publicId");
