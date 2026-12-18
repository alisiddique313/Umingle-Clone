# Umingle signaling service

Standalone WebSocket service for guest matchmaking, WebRTC signaling, live text chat, block lists, and report intake.

## Run locally
```bash
cd signaling
npm install
cp .env.example .env
npm run dev
``
Configure the web app's `NEXT_PUBLIC_SIGNALING_URL=ws://localhost:8787/ws` and run the Next.js app on port 3000.

## Protocol
Client sends `queue` with region/language, `next`, `leave`, `signal` (offer/answer/ICE), `chat`, `report`, and `block`. Server sends `welcome`, `queued`, `matched`, `signal`, `chat`, `peer-left`, and moderation acknowledgements. Matchmaking pairs only compatible region/language preferences and excludes either-direction blocks.

## Moderation API
- `GET /health`
- `GET /admin/reports` with `Authorization: Bearer MODERATOR_API_TOKEN`
- `GET /admin/blocks` with the same authorization

Reports, blocks, and audit-ready report records are append-only JSONL files in `DATA_DIR`. Mount a persistent volume for `DATA_DIR`; ephemeral hosting disks will lose moderation records on redeploy. Restrict the admin token to trusted moderators and rotate it if exposed.

## Production requirements
- Set `ALLOWED_ORIGINS` to the exact HTTPS origin(s) of the deployed web app.
- Deploy behind TLS so the browser connects using `wss://`.
- Configure a TURN service and provide its credentials to the web app. STUN alone is not reliable for all NAT/firewall combinations.
- Run multiple replicas only after replacing the in-memory queue/room maps with shared coordination (e.g. Redis); this implementation is single-instance.
- Add provider-backed age assurance, moderator authentication/RBAC, retention/deletion controls, alerting, abuse review, and load/security testing before public launch.
