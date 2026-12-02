# Versions figées : Node.js 24.23.0 inclut SQLite 3.54.1 (module node:sqlite), aucun module natif à compiler.
ARG NODE_IMAGE=node:24.23.0-alpine3.24

FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm test && npm prune --omit=dev

FROM ${NODE_IMAGE}
# Outil en ligne de commande sqlite3 : pratique pour inspecter la base pendant les tests.
RUN apk add --no-cache sqlite
WORKDIR /app
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/connexion >/dev/null || exit 1
CMD ["node", "build"]
