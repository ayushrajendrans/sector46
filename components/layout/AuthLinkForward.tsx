"use client";
import { useEffect } from "react";

/**
 * Supabase sign-in links land on the Site URL ("/") when the exact return address isn't allow-listed.
 * If the URL carries a sign-in code/token, forward it to the admin panel, which finishes the sign-in.
 */
export function AuthLinkForward() {
  useEffect(() => {
    const { search, hash, pathname } = window.location;
    if (pathname !== "/") return; // links sent to a specific page (e.g. /account) finish there
    if (/[?&](code|token_hash|error_description)=/.test(search) || /access_token=|error_description=/.test(hash)) {
      window.location.replace(`/admin${search}${hash}`);
    }
  }, []);
  return null;
}
