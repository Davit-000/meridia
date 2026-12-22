FROM node:26-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.30.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Public, and written into the page when it is built.
ARG VITE_TENSORPASS_SITE_KEY=
RUN pnpm build && pnpm prune --prod

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production PORT=5173 DATA_DIR=/data
COPY --from=build /app/package.json /app/server.prod.mjs ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/dist ./dist
RUN mkdir /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 5173
CMD ["node", "server.prod.mjs"]
