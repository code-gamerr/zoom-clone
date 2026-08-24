# Build context = repo root (Render / docker compose)
FROM node:22-bookworm-slim AS builder
WORKDIR /repo
COPY package.json package-lock.json ./
COPY frontend ./frontend
RUN npm ci && npm run build -w zoom-clone-frontend

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOST=0.0.0.0
# npm workspaces hoist deps to /repo/node_modules — not frontend/node_modules
COPY --from=builder /repo/frontend/.next ./.next
COPY --from=builder /repo/frontend/public ./public
COPY --from=builder /repo/frontend/package.json ./package.json
COPY --from=builder /repo/frontend/server.mjs ./server.mjs
COPY --from=builder /repo/frontend/next.config.ts ./next.config.ts
COPY --from=builder /repo/node_modules ./node_modules
EXPOSE 5173
CMD ["node", "server.mjs"]
