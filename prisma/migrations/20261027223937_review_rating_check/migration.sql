-- Rating must be 1–5. Prisma can't express CHECK constraints, so this is hand-written.
-- Guarded because the constraint was first added to the dev database by hand.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Review_rating_check') THEN
    ALTER TABLE "Review" ADD CONSTRAINT "Review_rating_check" CHECK ("rating" BETWEEN 1 AND 5);
  END IF;
END $$;
