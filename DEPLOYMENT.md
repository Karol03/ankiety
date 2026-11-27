# Server deployment

The production compose file publishes no host ports. Run the application behind
Cloudflare Tunnel and allow SSH only in the server firewall. SQLite is stored in
the Docker volume `survey_collection_data`, and the application and tunnel use
`restart: unless-stopped`.

The secret configuration must be kept outside the repository in `/opt/.env`:

```bash
cp .env.example /opt/.env
```

Set `CLOUDFLARE_TUNNEL_TOKEN` and `OPENAI_API_KEY` in `/opt/.env`, then run.
`OPENAI_API_KEY` is consumed only by the backend for administrator presentation
generation; it is never included in the frontend build or browser responses.

```bash
grep -q '^OPENAI_API_KEY=.' /opt/.env
```

Then run:

```bash
bash scripts/install-and-verify.sh
```

Configure the Cloudflare tunnel public hostname to the Docker service
`http://app:8000` (the included `cloudflared` container already uses that
private network). The script is safe to rerun: database initialization and
seed data are idempotent.

To inspect or update the deployment:

```bash
docker compose --env-file /opt/.env --profile tunnel ps
docker compose --env-file /opt/.env --profile tunnel logs -f
docker compose --env-file /opt/.env --profile tunnel pull cloudflared
docker compose --env-file /opt/.env --profile tunnel up -d
```

Back up the persistent database before upgrades:

```bash
docker run --rm \
  -v survey_collection_data:/data:ro \
  -v "$PWD/backups:/backup" \
  alpine:3.20 cp /data/survey.sqlite3 "/backup/survey-$(date +%Y%m%d-%H%M%S).sqlite3"
```
