FROM node:24-alpine AS deps
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
FROM node:24-alpine
WORKDIR /app/backend
COPY --from=deps /app/backend/ ./
COPY backend/src ./src
COPY database/migrations /app/database/migrations
USER node
CMD ["sh","-c","node src/scripts/migrate.js && exec node src/server.js"]
