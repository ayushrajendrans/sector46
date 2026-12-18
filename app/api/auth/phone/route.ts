/**
 * Swaps a Firebase phone-OTP proof for a Supabase session.
 * 1. Verify the Firebase ID token (Google's public keys, our Firebase project only).
 * 2. Find/create the Supabase user for that phone (internal email p<digits>@phone.sector46.com).
 * 3. Return a one-time magic-link hash the browser exchanges for a session. No email is sent.
 * Needs server env SUPABASE_SERVICE_ROLE_KEY (Vercel only — never in code).
 */
import { NextResponse } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/config";

export const runtime = "nodejs";

const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
import { FIREBASE_CONFIG } from "@/lib/firebase/config";
const PROJECT = FIREBASE_CONFIG.projectId;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

const phoneEmail = (digits: string) => `p${digits}@phone.sector46.com`;

export async function POST(req: Request) {
  if (!PROJECT || !SERVICE_KEY) return NextResponse.json({ error: "Mobile sign-in isn't set up yet — please use email." }, { status: 503 });
  let body: { idToken?: string; name?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!body.idToken) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  let phone = "";
  try {
    const { payload } = await jwtVerify(body.idToken, JWKS, { issuer: `https://securetoken.google.com/${PROJECT}`, audience: PROJECT, maxTokenAge: "10m" });
    phone = String(payload.phone_number ?? "");
  } catch {
    return NextResponse.json({ error: "Verification expired — please request a new code." }, { status: 401 });
  }
  const digits = phone.replace(/\D/g, "");
  if (!/^91[6-9]\d{9}$/.test(digits)) return NextResponse.json({ error: "Only Indian mobile numbers are supported." }, { status: 400 });

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const email = phoneEmail(digits);
  const name = body.name?.slice(0, 80);

  const created = await admin.auth.admin.createUser({
    email,
    phone: digits,
    email_confirm: true,
    phone_confirm: true,
    user_metadata: { name, phone: `+${digits}`, login: "phone" },
  });
  if (created.error && !/already|exists|registered/i.test(created.error.message)) {
    return NextResponse.json({ error: "This number is linked to another account — please sign in with email." }, { status: 409 });
  }
  if (created.data?.user) {
    await admin.from("profiles").update({ phone: `+${digits}`, ...(name ? { name } : {}) }).eq("id", created.data.user.id);
  }

  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const hash = link.data?.properties?.hashed_token;
  if (link.error || !hash) return NextResponse.json({ error: "Couldn't sign you in — please try again." }, { status: 500 });
  return NextResponse.json({ token_hash: hash });
}
