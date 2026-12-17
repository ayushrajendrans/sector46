import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabaseAsUser } from "@/lib/supabase/server";

/**
 * POST /api/revalidate  (Authorization: Bearer <admin access token>)
 * Called by the admin panel after product changes so the storefront refreshes immediately.
 * Only signed-in admins (checked in the database) can trigger it.
 */
export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = supabaseAsUser(token);
  const { data: user } = await sb.auth.getUser(token);
  if (!user?.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (!isAdmin) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as { slugs?: string[] };
  revalidateTag("products");
  revalidatePath("/", "layout");
  for (const s of body.slugs ?? []) revalidatePath(`/product/${s}`);
  return NextResponse.json({ ok: true });
}
