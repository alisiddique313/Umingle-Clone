# Umingle

**Meet someone new, naturally.**

Umingle is a safety-first, adults-only 1:1 video conversation platform. The experience is designed around spontaneous introductions, thoughtful controls, and privacy-conscious defaults.

## Current milestone

The repository currently contains the responsive product landing experience and the Next.js application foundation.

### Included
- Premium dark visual system with responsive desktop/mobile layouts.
- Umingle brand identity and landing page.
- Product introduction, how-it-works, and safety sections.
- Interactive preference preview for region and language.
- Accessible semantic page structure and metadata.
- GitHub Actions checks for TypeScript and production build.

### Not connected yet
The current landing page is a frontend foundation. It does **not** yet provide real matchmaking, live video, authentication, verified age checks, moderation operations, or payments. The call-to-action is intentionally a preview and does not claim to connect users.

## Planned product roadmap

1. **Experience foundation** — design system, responsive marketing pages, navigation, accessibility.
2. **Account & onboarding** — secure authentication, profile preferences, adults-only onboarding, provider-backed age assurance.
3. **Live room** — camera/microphone permission flow, device selection, WebRTC connection state, reconnect handling, text chat, next/end.
4. **Matchmaking** — queue management, region/language preferences, abuse-resistant rate limits, signaling service.
5. **Trust & safety** — report/block, moderation queue, escalation workflows, evidence retention policy, safety operations.
6. **Admin console** — role-based access, reports, account actions, audit log, operational metrics.
7. **Premium & billing** — entitlements, server-verified payment webhooks, receipts, cancellation and refunds.
8. **Production readiness** — privacy/legal review, load tests, observability, incident response, deployment and release automation.

## Planned architecture

- **Web:** Next.js App Router, React, TypeScript, Tailwind CSS.
- **Realtime media:** WebRTC with a dedicated signaling/matchmaking service.
- **Persistence:** PostgreSQL for accounts, preferences, reports, and audit records.
- **Realtime transport:** WebSocket signaling; evaluate an SFU only if product scale and call features require it.
- **Deployment:** web app and realtime service deployed separately, with secrets managed by the hosting platform.

The final infrastructure choices will be validated against expected traffic, reliability, privacy, and free-tier limits before launch.

## Local development

Requirements: Node.js 22+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

Quality checks:

```bash
npm run typecheck
npm run build
```

## Environment

See [`.env.example`](.env.example). Never commit real credentials or production secrets.

## Safety requirements before public launch

- A visual age gate is not age verification. Integrate a suitable age-assurance provider and review local legal obligations before allowing access.
- Camera and microphone must remain off until the user explicitly grants browser permission.
- Report, block, leave, and moderation escalation must work in the live product.
- Define clear retention, deletion, privacy, and incident-response policies.
- Do not expose private user data or payment secrets to the browser.
- Payment entitlements must be validated server-side from signed provider webhooks.

## License

No license has been selected yet. All rights reserved unless a license is added by the repository owner.
