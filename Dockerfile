FROM node:24-bookworm-slim AS frontend
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-bookworm-slim AS optimizer
WORKDIR /build/model_optimizer
COPY backend/model_optimizer/package*.json ./
RUN npm ci --omit=dev
COPY backend/model_optimizer/optimize.mjs ./

FROM python:3.12-slim-bookworm
WORKDIR /app/backend
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.lock.txt ./
RUN pip install --no-cache-dir -r requirements.lock.txt
COPY backend/app ./app
COPY backend/ai_service ./ai_service
COPY --from=optimizer /usr/local/bin/node /usr/local/bin/node
COPY --from=optimizer /build/model_optimizer ./model_optimizer
COPY --from=frontend /build/frontend/dist /app/frontend/dist
RUN mkdir -p /app/backend/data
RUN useradd --uid 10001 --create-home appuser && chown -R appuser:appuser /app
USER appuser
EXPOSE 8767
CMD ["python", "-m", "uvicorn", "app.main:create_app", "--factory", "--host", "0.0.0.0", "--port", "8767", "--no-access-log"]
