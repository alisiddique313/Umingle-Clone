import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "umingle-web",
    timestamp: new Date().toISOString(),
    integrations: {
      signaling: Boolean(process.env.NEXT_PUBLIC_SIGNALING_URL),
      billing: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
      ageAssurance: Boolean(process.env.AGE_ASSURANCE_API_KEY && process.env.AGE_ASSURANCE_API_URL),
    },
  });
}
