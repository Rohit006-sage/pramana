import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ configured: false }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  const { data, error } = await supabase.rpc("get_public_platform_stats");
  if (error || !data?.[0]) return NextResponse.json({ configured: false }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  return NextResponse.json({ configured: true, ...data[0] }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
