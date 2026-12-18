/**
 * Firebase is used only to send + check phone OTPs (project "sector46", owner contact@sector46.com).
 * These are Firebase's public web settings — safe in the browser; access is limited by authorised domains.
 */
export const FIREBASE_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAnoUiM9txvvg_oee08kGGxuyUJH3PrRzo",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "sector46.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "sector46",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:475876586257:web:d84904d0d70b26a71792b0",
};
/** Mobile OTP on the account page. On (SUPABASE_SERVICE_ROLE_KEY is set in Vercel). Set NEXT_PUBLIC_PHONE_LOGIN to anything but "on" won't disable it — edit PHONE_LOGIN_READY. */
const PHONE_LOGIN_READY = true;
export const PHONE_LOGIN = process.env.NEXT_PUBLIC_PHONE_LOGIN === "on" || PHONE_LOGIN_READY;
