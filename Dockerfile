FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends fonts-liberation2 && rm -rf /var/lib/apt/lists/*
RUN npm install --no-save --omit=dev --no-audit --no-fund pdfkit@0.16.0 pngjs@7.0.0
COPY index.html .
COPY backend ./backend
COPY tests/weekly.mjs tests/certificates.mjs tests/achievement-server.mjs tests/save-server.mjs tests/mailouts.mjs ./tests/
RUN node tests/weekly.mjs && node tests/certificates.mjs && node tests/achievement-server.mjs && node tests/save-server.mjs && node tests/mailouts.mjs
CMD ["node","backend/server.mjs"]
