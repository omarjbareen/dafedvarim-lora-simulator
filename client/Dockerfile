FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_CORE_API_URL
ARG VITE_AUTH_API_URL
ARG VITE_MDA_MAP_URL

ENV VITE_CORE_API_URL=$VITE_CORE_API_URL
ENV VITE_AUTH_API_URL=$VITE_AUTH_API_URL
ENV VITE_MDA_MAP_URL=$VITE_MDA_MAP_URL

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /usr/share/caddy
