ALTER TABLE "groups" ADD COLUMN "is_personal" BOOLEAN NOT NULL DEFAULT false;

-- Un solo grupo personal por usuario.
CREATE UNIQUE INDEX "groups_one_personal_per_owner" ON "groups" ("owner_id") WHERE "is_personal";
