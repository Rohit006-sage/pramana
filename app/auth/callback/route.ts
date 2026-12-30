import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const routeForRole: Record<string, string> = { student: "/student", startup: "/startup", admin: "/admin" };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  const supabase = await createSupabaseServerClient();
  if (!code || !supabase) return NextResponse.redirect(new URL("/login?error=auth-callback", url.origin));
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?error=auth-callback", url.origin));
  if (next?.startsWith("/") && !next.startsWith("//")) return NextResponse.redirect(new URL(next, url.origin));
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", url.origin));
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return NextResponse.redirect(new URL(routeForRole[profile?.role || ""] || "/login?error=role-not-set", url.origin));
}
