-- Marcas en reps en escalera. Solo agrega una tabla: no toca las marcas existentes.
CREATE TABLE "ladder_marks" (
    "id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "top_step" INTEGER NOT NULL,
    "weight" DOUBLE PRECISION,
    "value" DOUBLE PRECISION NOT NULL,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ladder_marks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ladder_marks_exercise_id_user_id_key" ON "ladder_marks"("exercise_id", "user_id");
CREATE INDEX "ladder_marks_exercise_id_value_idx" ON "ladder_marks"("exercise_id", "value");

ALTER TABLE "ladder_marks" ADD CONSTRAINT "ladder_marks_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ladder_marks" ADD CONSTRAINT "ladder_marks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
