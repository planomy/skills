FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends fonts-liberation2 && rm -rf /var/lib/apt/lists/*
RUN npm install --no-save --omit=dev --no-audit --no-fund pdfkit@0.16.0 pngjs@7.0.0
COPY index.html .
COPY backend ./backend
COPY tests/ ./tests/
RUN node tests/bank.mjs && node tests/save-client.cjs && node tests/progress-guard.mjs && node tests/backups.mjs && node tests/weekly.mjs && node tests/certificates.mjs && node tests/achievement-server.mjs && node tests/save-server.mjs && node tests/mailouts.mjs && node tests/security-server.mjs && node tests/load-server.mjs
CMD ["node","backend/server.mjs"]
