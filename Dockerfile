FROM node:24-bookworm-slim
WORKDIR /app
COPY index.html .
COPY backend ./backend
CMD ["node","backend/server.mjs"]
