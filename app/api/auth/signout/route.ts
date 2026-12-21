import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function signOut(req: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const reason = new URL(req.url).searchParams.get("reason");
  return NextResponse.redirect(new URL(reason === "inactive" ? "/login?error=inactive" : "/login", req.url), 303);
}

export const GET = signOut;
export const POST = signOut;
