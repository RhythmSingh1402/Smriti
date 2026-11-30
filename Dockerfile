FROM node:22-alpine

WORKDIR /app

# Install build tools required by better-sqlite3 (node-gyp)
RUN apk add --no-cache python3 make g++

# Copy package files
COPY package.json package-lock.json* ./
COPY client/package.json ./client/

# Install all dependencies
RUN npm install --production=false

# Install client dependencies
RUN cd client && npm install

# Copy source code
COPY . .

# Build frontend
RUN cd client && npx vite build

# Remove dev dependencies to slim down
RUN npm prune --production

# Create data directory
RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=3000
ENV TZ=Asia/Kolkata

EXPOSE 3000

CMD ["node", "server/index.js"]
