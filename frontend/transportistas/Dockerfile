# ---- Etapa 1: build ----
FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---- Etapa 2: runtime ----
FROM node:24-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/src/views ./src/views
COPY --from=build /app/public ./public
COPY --chown=node:node db.json ./data/db.json
COPY --chown=node:node ciclohub-mock ./ciclohub-mock
RUN chown node:node data ciclohub-mock

ENV NODE_ENV=production
ENV PORT=3004

USER node

EXPOSE 3004

HEALTHCHECK --interval=15s --timeout=3s --start-period=40s --retries=5 \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then(async r => { if (!r.ok || (await r.json()).status !== 'UP') process.exit(1); }).catch(() => process.exit(1))"

CMD ["node", "dist/main.js"]