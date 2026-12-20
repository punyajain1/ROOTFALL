# Deployment

For browser hosting, follow [Cloudflare Pages](CLOUDFLARE_PAGES.md). Only optional AI dialogue uses a Function.

## Node edition

The remaining instructions cover the single-process Node 24 + SQLite loopback application.

## Local development (recommended)

```sh
npm ci --ignore-scripts
npm start
```

Open `http://127.0.0.1:4173`. To enable live models or telemetry later, copy `.env.example` to `.env`, add credentials privately, and start with:

```sh
node --env-file=.env src/server/server.ts
```

## Optional container packaging

A non-root `Dockerfile` and `.dockerignore` are included for reproducible local packaging:

```sh
docker build -t rootfall .
docker run --rm -p 127.0.0.1:4173:4173 -v rootfall-data:/data rootfall
```

Keep port binding on `127.0.0.1` unless you place a TLS reverse proxy in front of the service.

## Production checklist (before any public hosting)

1. Terminate HTTPS in a reverse proxy and enforce HSTS.
2. Adjust host/origin checks in `server.ts` to match your exact public hostname.
3. Move inline `<script type="importmap">` / `<style>` in `index.html` to external files or nonces so CSP can drop `'unsafe-inline'`.
4. Add authentication, session expiration, and automated cleanup of stale saves.
5. Pass `PROVIDER`, API keys, `EMBEDDING_*`, `OTEL_EXPORTER_OTLP_ENDPOINT`, or `LANGFUSE_*` only via secret storage — never commit `.env`.
6. Run one server process per SQLite database file and back up `/data/world.sqlite` cleanly.
