# Single-player loopback/reverse-proxy container image (Node 24, non-root).
FROM node:24-alpine

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev && addgroup -S rootfall && adduser -S rootfall -G rootfall

COPY --chown=rootfall:rootfall index.html ./
COPY --chown=rootfall:rootfall src ./src
RUN mkdir -p /data && chown rootfall:rootfall /data

ENV PORT=4173 \
    SAVE=/data/world.sqlite \
    PROVIDER=offline

USER rootfall
EXPOSE 4173
CMD ["node", "src/server/server.ts"]
