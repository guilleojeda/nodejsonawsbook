# Use the official Node.js image as the base image
FROM node:26-bookworm-slim

# Create the app directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm ci && npm cache clean --force

# Copy app source with ownership for the built-in non-root account
COPY --chown=node:node . .
# Switch to the built-in non-root account for runtime
USER node

# Do not expose internal parser details in production responses.
ENV NODE_ENV=production

# Expose the port the app runs on
EXPOSE 3000

# Define health check
HEALTHCHECK --interval=30s --timeout=3s \
  CMD node -e "require('http') \
    .get('http://localhost:' + (process.env.PORT || \
      3000) + '/health', res => process.exit( \
        res.statusCode === 200 ? 0 : 1)) \
    .on('error', () => process.exit(1))"

# Start the app as a direct Node process
CMD [ "node", "app.js" ]
