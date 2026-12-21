FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies only when needed
FROM base AS dependencies
COPY package*.json ./
RUN npm install --omit=dev

FROM base AS build
COPY . .
RUN npm run build

FROM nginx:alpine AS production
COPY --from=build /app/dist ./usr/share/nginx/html
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]