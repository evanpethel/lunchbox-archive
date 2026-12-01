# syntax=docker/dockerfile:1
#
# One image runs the whole product: the Express API plus the built React app.
# Build:  docker build -t lunchbox-archive .
# Run:    see docker-compose.yml (it also starts PostgreSQL)

# ---- Stage 1: build the React client -------------------------------------
FROM node:22-bookworm-slim AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---- Stage 2: install server dependencies and generate the Prisma client --
FROM node:22-bookworm-slim AS server-deps
WORKDIR /app/server
# bcrypt is a native module; the build tools are only needed in this stage.
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
COPY server/package*.json ./
RUN npm ci
COPY server/prisma ./prisma
COPY server/prisma.config.ts ./
# Generating the client does not connect to a database; the URL is a placeholder.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npx prisma generate

# ---- Stage 3: runtime image ----------------------------------------------
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app/server
COPY --from=server-deps /app/server/node_modules ./node_modules
COPY server/ ./
COPY --from=client-build /app/client/dist /app/client/dist
RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh && chown -R node:node /app
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||5000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["./docker-entrypoint.sh"]
