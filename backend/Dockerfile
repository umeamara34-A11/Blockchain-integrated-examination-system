# Build from the REPO ROOT (the base schema lives in ../Database):
#   docker build -f backend/Dockerfile .
FROM node:22-alpine
WORKDIR /app/backend
ENV NODE_ENV=production
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY Database/blockchain_exam_system_full.sql /app/Database/blockchain_exam_system_full.sql
RUN mkdir -p uploads anchors backups && chown -R node:node /app
USER node
EXPOSE 5001
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-5001}/api/health || exit 1
CMD ["node", "server.js"]
