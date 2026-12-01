#!/bin/sh
# Container startup: apply database migrations, optionally load demo data,
# then start the API (which also serves the built client).
set -e

npx prisma migrate deploy

if [ "$SEED_ON_START" = "true" ]; then
  npm run seed
fi

exec node src/index.js
