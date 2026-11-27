#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

WITH_TUNNEL=false
if [[ "${1:-}" == "--with-tunnel" ]]; then
  WITH_TUNNEL=true
elif [[ $# -gt 0 ]]; then
  echo "Usage: $0 [--with-tunnel]" >&2
  exit 2
fi

command -v docker >/dev/null || { echo "Docker is required." >&2; exit 1; }
docker compose version >/dev/null || { echo "Docker Compose v2 is required." >&2; exit 1; }

if [[ ! -f deployment/.env ]]; then
  cp deployment/.env.example deployment/.env
  echo "Created deployment/.env from deployment/.env.example."
  if [[ "$WITH_TUNNEL" == true ]]; then
    echo "Set CLOUDFLARE_TUNNEL_TOKEN in deployment/.env and run this script again." >&2
    exit 1
  fi
fi

compose() {
  docker compose --env-file deployment/.env "$@"
}

if [[ "$WITH_TUNNEL" == true ]]; then
  set -a
  # shellcheck disable=SC1091
  source deployment/.env
  set +a
  [[ -n "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]] || {
    echo "CLOUDFLARE_TUNNEL_TOKEN is required for --with-tunnel." >&2
    exit 1
  }
  COMPOSE_ARGS=(--profile tunnel)
else
  COMPOSE_ARGS=()
fi

compose "${COMPOSE_ARGS[@]}" build --pull
compose "${COMPOSE_ARGS[@]}" up -d

for attempt in $(seq 1 30); do
  status="$(compose ps -q app | xargs -r docker inspect --format '{{.State.Health.Status}}' 2>/dev/null || true)"
  if [[ "$status" == "healthy" ]]; then
    break
  fi
  if [[ "$status" == "unhealthy" ]]; then
    compose logs --tail=100 app
    exit 1
  fi
  [[ "$attempt" -eq 30 ]] && {
    compose logs --tail=100 app
    echo "Application did not become healthy." >&2
    exit 1
  }
  sleep 2
done

compose exec -T app python backend/scripts/seed.py
compose exec -T app python -c \
  "import urllib.request; assert urllib.request.urlopen('http://127.0.0.1:8000/health').status == 200"
compose exec -T app python -c \
  "from pathlib import Path; assert Path('/data/survey.sqlite3').exists()"

if [[ "$WITH_TUNNEL" == true ]]; then
  tunnel_status="$(compose --profile tunnel ps -q cloudflared | xargs -r docker inspect --format '{{.State.Status}}')"
  [[ "$tunnel_status" == "running" ]] || {
    compose --profile tunnel logs --tail=100 cloudflared
    echo "cloudflared is not running." >&2
    exit 1
  }
fi

echo "Application setup verified. No host port is published; use Cloudflare Tunnel to reach app:8000."
