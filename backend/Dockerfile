# Backend image: Node.js runs the Express API.
FROM node:22-alpine
WORKDIR /app

# Prisma's query engine needs OpenSSL.
RUN apk add --no-cache openssl

# Install dependencies first so Docker can cache this step.
# The Prisma schema is needed because "npm ci" runs "prisma generate".
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci --omit=dev

COPY src ./src

EXPOSE 5000
# Apply database migrations, then start the API.
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
