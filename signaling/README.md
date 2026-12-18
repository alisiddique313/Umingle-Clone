# Umingle signaling service

Standalone WebSocket service for guest matchmaking, WebRTC signaling, live text chat, block lists, and moderation reports.

## Run locally
1. Open a terminal in the signaling folder.
2. Run npm install.
3. Copy .env.example to .env and set secrets.
4. Run npm run dev.
5. Set NEXT_PUBLIC_SIGNALING_URL=ws://localhost:8787/ws in the web app.

## Guest sessions
The GET /session endpoint issues a signed, seven-day pseudonymous guest token. The browser stores it locally; no email, password, or account is required. Set a strong persistent SESSION_SECRET in production so guest identity and block records remain valid across restarts. Treat the token as sensitive session data.

## WebSocket protocol
Client actions: queue (region/language), next, leave, signal (offer/answer/ICE), chat, report, and block.
Server events: welcome, queued, matched, signal, chat, peer-left, and moderation acknowledgements.
Matching excludes incompatible region/language preferences and either-direction blocks.

## Moderator API
All endpoints require Authorization: Bearer MODERATOR_API_TOKEN.
- GET /admin/reports — newest 500 reports, with latest moderation status.
- PATCH /admin/reports/:id — JSON body: { status: reviewing|actioned|dismissed, notes: optional }.
- GET /admin/blocks — block pairs.
- GET /health — service health.

Reports, block records, and moderation status/audit events are append-only JSONL files in DATA_DIR. Mount a persistent volume; ephemeral disks lose records on redeploy. Protect the moderator token and data volume.

## Production requirements and limits
- Set ALLOWED_ORIGINS to exact deployed HTTPS web origins.
- Deploy behind TLS and use wss://.
- Configure TURN for reliable peer connections behind restrictive NATs; STUN alone is not sufficient.
- This is a single-instance service: queue and active rooms are in memory. Use shared Redis coordination before scaling to multiple replicas.
- Add a moderator dashboard with staff identity/RBAC, evidence review, retention/deletion workflows, alerts, and appeals before public launch.
- Complete provider-backed age assurance, privacy/legal review, abuse testing, and load/security testing before public launch.