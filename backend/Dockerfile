FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies only when needed
FROM base AS dependencies
COPY package*.json ./
RUN npm install --omit=prod

FROM base AS build
COPY . .
RUN npm prune --production

FROM base AS production
ENV NODE_ENV=production
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist  # If using TypeScript compilation
EXPOSE 4000
USER appuser
CMD ["node", "src/server.js"]