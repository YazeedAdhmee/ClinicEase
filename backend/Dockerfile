# Backend image: Node.js runs the Express API.
FROM node:22-alpine
WORKDIR /app

# Install dependencies first so Docker can cache this step.
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

EXPOSE 5000
CMD ["node", "src/server.js"]
