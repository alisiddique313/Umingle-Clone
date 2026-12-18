# Umingle

Safety-first, adults-only random 1:1 video conversation product. Guest-first: no login or signup.

## Web app
```bash
npm install
cp .env.example .env.local
npm run dev
``

## Real-time service
A separate Node.js WebSocket service now provides guest matchmaking, WebRTC signaling, live text chat, region/language preferences, report intake, and persistent block records:
```bash
cd signaling
npm install
cp .env.example .env
npm run dev
``
Set `NEXT_PUBLIC_SIGNALING_URL=ws://localhost:8787/ws` in the web app. In production use a TLS WebSocket URL (`wss://...`) and configure `ALLOWED_ORIGINS`, `MODERATOR_API_TOKEN`, and a persistent `DATA_DIR` volume. See [signaling/README.md](signaling/README.md).

## Current implementation limits
- Matchmaking and room state are in-memory and designed for one signaling instance. Use shared Redis coordination before horizontal scaling.
- Reports and blocks are append-only JSONL records on the signaling server's persistent disk. Back up and protect that volume.
- The admin API is token-protected but is not a full moderator dashboard or multi-role RBAC system.
- STUN is configured by default; production deployments should configure TURN for reliable peer connections.
- Public launch must remain restricted until provider-backed age assurance, moderator RBAC, privacy/retention controls, abuse monitoring, and legal review are complete.
- Billing is intentionally not part of this branch.

## Checks
`npm run typecheck` and `npm run build` for the web app. Run the signaling service with Node.js 22+.
