/** Firebase is used only to send + check phone OTPs. Values are public web config (safe in the browser). */
export const FIREBASE_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};
/** Mobile OTP shows only once Firebase is configured. */
export const PHONE_LOGIN = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
