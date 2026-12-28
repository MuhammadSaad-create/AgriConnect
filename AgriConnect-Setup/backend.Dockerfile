FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && test -f dist/main.js && test -f dist/database/data-source.js
FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
RUN touch .env
USER node
CMD ["sh","-c","node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js && exec node dist/main.js"]
