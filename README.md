# Umingle

Safety-first, adults-only random 1:1 video conversation product.

## Included
- Responsive landing experience and shared navigation.
- Match room UI with explicit camera/microphone permission, local preview, preferences, text-chat preview, leave and report controls.
- Account-free guest-first direction: no login or signup wall.
- Health endpoint showing optional integration configuration without exposing secrets.
- GitHub Actions typecheck and production build.

## Important status
This repository does not use Supabase. There is no Supabase project, SDK, database schema, or Supabase environment configuration in this app. The current match page is a UI foundation with local camera preview only: it does not pair users or transmit media between browsers. Text chat, profile preferences, report/block handling, guest session persistence, moderation operations, provider-backed age assurance, admin permissions, and billing are not yet connected to production services.

## Environment configuration
Copy `.env.example` to `.env.local` and fill only the services you choose to configure:
- `NEXT_PUBLIC_SIGNALING_URL`: public URL of a separately deployed WebSocket signaling/matchmaking service.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`: server-only Stripe credentials. Never expose these in browser code.
- `AGE_ASSURANCE_API_KEY` and `AGE_ASSURANCE_API_URL`: server-side age-assurance provider credentials and endpoint.

No Supabase variables are required. Do not add a database or account-registration requirement to the guest-first flow.

## Local development
Node.js 22+ and npm required.
```bash
npm install
cp .env.example .env.local
npm run dev
``

Checks: `npm run typecheck` and `npm run build`.

## Safety launch checklist
- [ ] Provider-backed age assurance and legal review before public access.
- [ ] Working report, block, leave, moderation escalation, and appeals.
- [ ] Privacy notice, deletion/export flows, retention policy, incident response.
- [ ] Secure short-lived guest sessions, origin protections, and abuse rate limits.
- [ ] WebRTC signaling security, TURN, reconnection and load tests.
- [ ] Server-verified payment webhooks, entitlements, refunds and cancellation.
- [ ] Admin role-based access control and auditable moderation actions.

A self-declared age checkbox is not age verification. Keep public access restricted until the age-assurance, moderation, privacy, and legal requirements are implemented and reviewed.
