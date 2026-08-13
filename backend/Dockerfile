FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y python3 make g++ libsqlite3-dev build-essential && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev --build-from-source=better-sqlite3

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/node_modules ./node_modules
COPY . .
EXPOSE 4000
CMD ["node", "server.js"]