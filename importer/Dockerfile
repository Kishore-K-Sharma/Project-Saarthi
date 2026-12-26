# Built from the repo root so the sample CSV can be copied in:
#   docker build -f importer/Dockerfile .
FROM node:24-alpine
WORKDIR /app/importer
COPY importer/package*.json ./
RUN npm ci --omit=dev
COPY importer/src ./src
COPY data/prices.csv /app/data/prices.csv
CMD ["node", "src/import-prices.ts"]
