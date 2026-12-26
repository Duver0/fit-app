#!/bin/sh
# Build de la API en Vercel (ver "buildCommand" en vercel.json).
set -e
SCHEMA=apps/api/prisma/schema.prisma

npx prisma@5.22.0 generate --schema "$SCHEMA"

# Las vistas previas solo comprueban que compile: no deben migrar la base de datos.
if [ "$VERCEL_ENV" = "preview" ]; then
  echo "Vista previa: se omiten las migraciones."
else
  npx prisma@5.22.0 migrate deploy --schema "$SCHEMA"
fi

npx -p typescript@5 tsc -p apps/api/tsconfig.json
