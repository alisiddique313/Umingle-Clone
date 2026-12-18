# Umingle
Safety-first, adults-only random 1:1 video conversation product.

## Included
- Responsive landing experience and shared navigation.
- Match room UI with explicit camera/microphone permission, local preview, preferences, text-chat preview, leave and report controls.
- Login/signup, profile, safety, pricing, and admin-console preview routes.
- Health endpoint showing integration configuration without exposing secrets.
- Initial Supabase schema for profiles, blocks, reports, and moderation audit records.
- GitHub Actions typecheck and production build.

## Important status
This is an application foundation, **not yet a production-ready random video chat service**. The match page provides local camera preview only: it does not pair users or transmit media between browsers. Text chat is local preview. Authentication, persistent profiles, server-enforced blocks, moderation operations, provider-backed age assurance, admin permissions, and billing require integrations. The admin route is a UI preview and must not be used for real moderation.

## Connect services
1. Create Supabase and apply `supabase/schema.sql` in its SQL editor.
2. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Implement auth callbacks and profile creation before enabling account access.
3. Deploy a dedicated authenticated WebSocket signaling/matchmaking service. Add `NEXT_PUBLIC_SIGNALING_URL`. Implement queue matching, block filtering, rate limits, WebRTC signaling, TURN credentials, abuse controls, and monitoring.
4. Select an age-assurance provider and integrate server-side verification. A checkbox or date-of-birth field is not age verification. Restrict public access until legal and child-safety review is complete.
5. Integrate a payment provider with signed server-side webhooks, idempotency, entitlement checks, cancellation and refunds. Never trust client-side payment state.
6. Implement moderator roles using server-side claims, private evidence storage with retention limits, audited actions, and escalation procedures.

## Local development
Node.js 22+ and npm required.
```bash
npm install
cp .env.example .env.local
npm run dev
```
Checks: `npm run typecheck` and `npm run build`.

## Safety launch checklist
- [ ] Provider-backed age assurance and legal review.
- [ ] Working report, block, leave, moderation escalation, and appeals.
- [ ] Privacy notice, deletion/export flows, retention policy, incident response.
- [ ] Secure auth, sessions, CSRF/origin protections, abuse rate limits.
- [ ] WebRTC signaling security, TURN, reconnection and load tests.
- [ ] Server-verified payment webhooks and refund/cancellation.
- [ ] Admin RBAC and immutable audit trail.
