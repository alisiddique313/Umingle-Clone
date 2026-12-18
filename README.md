# Umingle

Safety-first, adults-only random 1:1 video conversation product. Guest-first: no login or signup.

## Web app
npm install
cp .env.example .env.local
npm run dev

## Real-time service
A separate Node.js WebSocket service provides pseudonymous guest sessions, random matchmaking, WebRTC signaling, live text chat, region/language preferences, reporting, and block persistence.
1. Open the signaling folder.
2. Run npm install.
3. Copy .env.example to .env and set SESSION_SECRET and MODERATOR_API_TOKEN.
4. Run npm run dev.
Set NEXT_PUBLIC_SIGNALING_URL=ws://localhost:8787/ws in the web app. In production use a TLS WebSocket URL (wss://...) and configure ALLOWED_ORIGINS, a strong SESSION_SECRET, MODERATOR_API_TOKEN, and persistent DATA_DIR. See signaling/README.md.

## Current implementation limits
- Matchmaking and active room state are in memory and designed for one signaling instance. Use shared Redis coordination before horizontal scaling.
- Reports, block records, and moderation status events are append-only JSONL files on the signaling server's persistent disk. Back up and protect that volume.
- A token-protected moderation API is included; a full staff dashboard, per-moderator RBAC, evidence workflow, and appeals are not yet included.
- STUN is configured by default; production deployments should configure TURN for reliable peer connections.
- Public launch must remain restricted until provider-backed age assurance, moderator RBAC, privacy/retention controls, abuse monitoring, and legal review are complete.
- Billing is intentionally not part of this branch.

## Checks
Run npm run typecheck and npm run build for the web app. The signaling service requires Node.js 22+.