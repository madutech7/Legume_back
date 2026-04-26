# Build stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /usr/src/app

COPY package*.json ./
# Install only production dependencies
RUN npm ci --only=production

# Copy built assets from builder
COPY --from=builder /usr/src/app/dist ./dist

# Optional: if you have static files or views, copy them too
# COPY --from=builder /usr/src/app/public ./public

# Set Node environment
ENV NODE_ENV=production

EXPOSE 3000

# Start the application
CMD ["node", "dist/main"]
