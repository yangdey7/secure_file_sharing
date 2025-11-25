# Dockerfile
FROM node:20-alpine

# Create app dir
WORKDIR /app
# Create non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
# Copy only package files first for caching
COPY package*.json ./
RUN npm ci --only=production
COPY . .
# best practice: drop capabilities / run as non-root
USER appuser
# Ensure node doesn't run as root and avoid env leaks
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]
