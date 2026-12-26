ALTER TABLE "monitors" ADD COLUMN "automaticChecksUsed" INTEGER NOT NULL DEFAULT 0
  CHECK ("automaticChecksUsed" BETWEEN 0 AND 10);
