FROM node:20-alpine AS frontend-build

WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
COPY shared/ /build/shared/
RUN npm run build

FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    SURVEY_DB_PATH=/data/survey.sqlite3 \
    COOKIE_SECURE=true

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       libpango-1.0-0 \
       libpangoft2-1.0-0 \
       libharfbuzz0b \
       libfontconfig1 \
       fonts-dejavu \
    && rm -rf /var/lib/apt/lists/*

COPY backend/pyproject.toml backend/
RUN python -m pip install --upgrade pip \
    && python -m pip install ./backend

COPY backend/ backend/
RUN python backend/scripts/build_name_index.py backend/app/data/name_index.txt.gz
COPY --from=frontend-build /build/frontend/dist/ /app/backend/static/

RUN useradd --create-home --uid 10001 appuser \
    && mkdir -p /data \
    && chown -R appuser:appuser /app /data

USER appuser
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"

CMD ["python", "-m", "uvicorn", "app.main:app", "--app-dir", "backend", "--host", "0.0.0.0", "--port", "8000"]
