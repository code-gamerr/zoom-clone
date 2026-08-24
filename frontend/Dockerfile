# Simplified frontend image (build context = repo root via compose)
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
ENV PORT=5173
COPY --from=builder /repo/frontend/.next ./.next
COPY --from=builder /repo/frontend/public ./public
COPY --from=builder /repo/frontend/package.json ./package.json
COPY --from=builder /repo/frontend/server.mjs ./server.mjs
COPY --from=builder /repo/frontend/next.config.ts ./next.config.ts
COPY --from=builder /repo/frontend/node_modules ./node_modules
COPY --from=builder /repo/node_modules /repo/node_modules
# Resolve workspace deps from monorepo node_modules
ENV NODE_PATH=/repo/node_modules
EXPOSE 5173
CMD ["node", "server.mjs"]
