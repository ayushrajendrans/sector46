"use client";
/**
 * Mobile OTP: Firebase sends the SMS and checks the code, then /api/auth/phone swaps the
 * Firebase proof for a normal Supabase session — so orders, RLS and admin work unchanged.
 */
import { initializeApp, getApps } from "firebase/app";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, signOut, type ConfirmationResult } from "firebase/auth";
import { FIREBASE_CONFIG } from "@/lib/firebase/config";
import { supabaseBrowser } from "@/lib/supabase/client";

const fbAuth = () => {
  const app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
  const a = getAuth(app);
  a.languageCode = "en";
  return a;
};

let verifier: RecaptchaVerifier | null = null;

/** 10-digit Indian mobile → E.164 (+91…). Returns "" if invalid. */
export function toE164(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : "";
}

const friendly = (e: unknown) => {
  const code = (e as { code?: string })?.code ?? "";
  console.error("[phone-otp]", code, (e as Error)?.message ?? e);
  if (code.includes("invalid-phone-number")) return "That mobile number doesn't look right.";
  if (code.includes("too-many-requests") || code.includes("quota")) return "Too many attempts — please try again in a little while.";
  if (code.includes("invalid-verification-code")) return "That code is wrong.";
  if (code.includes("code-expired")) return "That code has expired — request a new one.";
  if (code.includes("captcha")) return "Please complete the check and try again.";
  return "Couldn't send the code — please try again or use email.";
};

/** Sends the OTP. `containerId` is an empty div for Google's invisible reCAPTCHA. */
export async function sendPhoneCode(phone: string, containerId: string): Promise<ConfirmationResult> {
  const e164 = toE164(phone);
  if (!e164) throw new Error("Enter a valid 10-digit mobile number");
  try {
    // fresh element every attempt — reCAPTCHA can't render twice into the same node
    try {
      verifier?.clear();
    } catch {}
    verifier = null;
    const host = document.getElementById(containerId);
    if (!host) throw new Error("recaptcha container missing");
    host.innerHTML = "";
    const el = document.createElement("div");
    host.appendChild(el);
    verifier = new RecaptchaVerifier(fbAuth(), el, { size: "invisible" });
    return await signInWithPhoneNumber(fbAuth(), e164, verifier);
  } catch (e) {
    try {
      verifier?.clear();
    } catch {}
    verifier = null;
    throw new Error(friendly(e));
  }
}

/** Checks the code, then signs the customer into SECTOR 46. */
export async function verifyPhoneCode(confirm: ConfirmationResult, code: string, name?: string) {
  let idToken: string;
  try {
    const cred = await confirm.confirm(code);
    idToken = await cred.user.getIdToken();
  } catch (e) {
    throw new Error(friendly(e));
  }
  const r = await fetch("/api/auth/phone", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken, name: name?.trim() || undefined }),
  });
  const j = (await r.json().catch(() => ({}))) as { token_hash?: string; error?: string };
  if (!r.ok || !j.token_hash) throw new Error(j.error || "Couldn't sign you in — please try again.");
  const { error } = await supabaseBrowser().auth.verifyOtp({ token_hash: j.token_hash, type: "magiclink" });
  if (error) throw new Error("Couldn't sign you in — please try again.");
  signOut(fbAuth()).catch(() => {});
}
