# MyVol Admin: Next.js standalone server.
# docker build --build-arg API_ORIGIN=https://api.myvol.org -t myvol-admin .
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
# Required: the API rewrites are fixed at build time, so a missing value would ship a
# panel that calls localhost inside the container.
ARG API_ORIGIN
ARG NEXT_PUBLIC_SITE_URL=https://myvol.org
RUN test -n "$API_ORIGIN" || (echo "Pass --build-arg API_ORIGIN=https://api.myvol.org" >&2 && exit 1)
ENV API_ORIGIN=$API_ORIGIN NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production PORT=3002 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3002
CMD ["node", "server.js"]
