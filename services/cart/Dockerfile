FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

RUN addgroup -g 1100 -S appgroup || true && \
    adduser -u 1100 -S appuser -G appgroup || true

USER appuser

EXPOSE 8003

CMD ["node", "src/index.js"]