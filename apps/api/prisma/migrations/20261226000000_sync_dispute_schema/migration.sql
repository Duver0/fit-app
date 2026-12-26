-- Pone al día el historial de migraciones con schema.prisma.
-- Producción ya tiene estos cambios (se aplicaron fuera de las migraciones), así
-- que cada paso comprueba antes si hace falta: allí esta migración no cambia nada.

-- Enums
ALTER TYPE "dispute_status" ADD VALUE IF NOT EXISTS 'CANCELLED';

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'vote_option' AND n.nspname = current_schema()
  ) THEN
    CREATE TYPE "vote_option" AS ENUM ('REAL', 'FAKE');
  END IF;
END $$;

-- group_members
ALTER TABLE "group_members" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX IF NOT EXISTS "group_members_group_id_is_active_idx" ON "group_members"("group_id", "is_active");

-- disputes
ALTER TABLE "disputes"
  ADD COLUMN IF NOT EXISTS "cancelled_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "cancelled_by_id" UUID,
  ADD COLUMN IF NOT EXISTS "cooldown_until" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "disputed_value" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "group_id" UUID;

UPDATE "disputes" d SET "group_id" = p."group_id"
FROM "performance_records" p
WHERE p."id" = d."performance_id" AND d."group_id" IS NULL;

ALTER TABLE "disputes" ALTER COLUMN "group_id" SET NOT NULL;
ALTER TABLE "disputes" ALTER COLUMN "expires_at" DROP NOT NULL;

DROP INDEX IF EXISTS "disputes_status_idx";
CREATE INDEX IF NOT EXISTS "disputes_group_id_status_idx" ON "disputes"("group_id", "status");
CREATE INDEX IF NOT EXISTS "disputes_status_expires_at_idx" ON "disputes"("status", "expires_at");
CREATE INDEX IF NOT EXISTS "disputes_group_id_created_at_idx" ON "disputes"("group_id", "created_at");

-- dispute_votes: el voto era booleano (true = a favor de la disputa = FAKE)
DO $$ BEGIN
  IF (
    SELECT data_type FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'dispute_votes' AND column_name = 'vote'
  ) = 'boolean' THEN
    ALTER TABLE "dispute_votes" ALTER COLUMN "vote" TYPE "vote_option"
      USING (CASE WHEN "vote" THEN 'FAKE' ELSE 'REAL' END)::"vote_option";
  END IF;
END $$;

-- performance_records
ALTER TABLE "performance_records"
  ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deleted_by_dispute_id" UUID,
  ADD COLUMN IF NOT EXISTS "dispute_result" "dispute_status",
  ADD COLUMN IF NOT EXISTS "disputed_at" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "performance_records_deleted_by_dispute_id_key" ON "performance_records"("deleted_by_dispute_id");
CREATE INDEX IF NOT EXISTS "performance_records_deleted_at_idx" ON "performance_records"("deleted_at");

-- Llaves foráneas
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'disputes_group_id_fkey' AND conrelid = '"disputes"'::regclass) THEN
    ALTER TABLE "disputes" ADD CONSTRAINT "disputes_group_id_fkey"
      FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'disputes_cancelled_by_id_fkey' AND conrelid = '"disputes"'::regclass) THEN
    ALTER TABLE "disputes" ADD CONSTRAINT "disputes_cancelled_by_id_fkey"
      FOREIGN KEY ("cancelled_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'performance_records_deleted_by_dispute_id_fkey' AND conrelid = '"performance_records"'::regclass) THEN
    ALTER TABLE "performance_records" ADD CONSTRAINT "performance_records_deleted_by_dispute_id_fkey"
      FOREIGN KEY ("deleted_by_dispute_id") REFERENCES "disputes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
