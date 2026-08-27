# Use official Node.js runtime as parent image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install dependencies
RUN npm ci --omit=dev

# Copy source code
COPY . .

# Set environment defaults
ENV PORT=5002
ENV NODE_ENV=production

# Expose port
EXPOSE 5002

# Run command
CMD ["node", "index.js"]
