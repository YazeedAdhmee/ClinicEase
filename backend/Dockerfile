# Production image for the backend, built in two stages.

# ---- Stage 1: install the production dependencies ----
FROM node:22-alpine AS deps
# Prisma's query engine needs OpenSSL.
RUN apk add --no-cache openssl
WORKDIR /app
# The Prisma schema is needed because "npm ci" runs "prisma generate".
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci --omit=dev

# ---- Stage 2: the small image that actually runs ----
# Only the installed node_modules are copied from stage 1, not the
# npm cache or temporary build files.
FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY prisma ./prisma
COPY src ./src

# Do not run as root inside the container.
USER node
EXPOSE 5000
# Apply database migrations, then start the API.
# Secrets (DATABASE_URL, JWT_SECRET) come from environment variables, never from the image.
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
