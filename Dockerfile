# Stage 1: Build the React Application
FROM node:20-alpine AS build

WORKDIR /app

# Copy dependency specifications
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy project source code
COPY . .

# Build production frontend bundle
RUN npm run build

# Stage 2: Production Full-Stack Server (API + Static Frontend + SQLite)
FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy backend server script and built frontend assets
COPY --from=build /app/dist ./dist
COPY server.js ./

# Create data directory for SQLite database persistence
RUN mkdir -p /app/data

EXPOSE 3000

VOLUME ["/app/data"]

CMD ["node", "server.js"]
