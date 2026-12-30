import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { demoCookieName, isDemoMode, verifyDemoToken, type AppRole } from "@/lib/auth/demo-session";

const protectedRole: Record<string, AppRole> = { "/student": "student", "/startup": "startup", "/admin": "admin" };
const routeForRole: Record<AppRole, string> = { student: "/student", startup: "/startup", admin: "/admin" };
const queryRole: Record<AppRole, string> = { student: "Student", startup: "Startup", admin: "Placement cell" };

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isDemo = isDemoMode();
  const pathRole = protectedRole[pathname] || (pathname.startsWith("/student/") ? "student" : undefined);

  if (pathname === "/dashboard" && isDemo) {
    const demoRole = await verifyDemoToken(request.cookies.get(demoCookieName)?.value);
    if (!demoRole) return NextResponse.redirect(new URL("/login", request.url));
    return NextResponse.redirect(new URL(routeForRole[demoRole], request.url));
  }

  if (pathRole) {
    const demoRole = isDemo ? await verifyDemoToken(request.cookies.get(demoCookieName)?.value) : null;
    if (demoRole) {
      if (demoRole !== pathRole) return NextResponse.redirect(new URL(routeForRole[demoRole], request.url));
      if (pathname === "/admin") return NextResponse.next();
      if (pathname !== "/student" && pathname !== "/startup" && pathname !== "/admin") return NextResponse.next();
      const target = request.nextUrl.clone();
      target.pathname = "/dashboard";
      target.searchParams.set("role", queryRole[demoRole]);
      return NextResponse.rewrite(target);
    }

    if (isDemo) return NextResponse.redirect(new URL(`/login?role=${pathRole}&returnTo=${encodeURIComponent(pathname)}`, request.url));

    const response = NextResponse.next({ request });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return NextResponse.redirect(new URL("/login?error=auth-not-configured", request.url));
    const supabase = createServerClient(url, key, { cookies: { getAll: () => request.cookies.getAll(), setAll: values => values.forEach(({ name, value, options }) => { request.cookies.set(name, value); response.cookies.set(name, value, options); }) } });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.redirect(new URL(`/login?role=${pathRole}`, request.url));
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (!profile || profile.role !== pathRole) return NextResponse.redirect(new URL(`/login?role=${profile?.role || "student"}&error=wrong-role`, request.url));
    if (pathname === "/admin") return response;
    if (pathname !== "/student" && pathname !== "/startup" && pathname !== "/admin") return response;
    const target = request.nextUrl.clone();
    target.pathname = "/dashboard";
    target.searchParams.set("role", queryRole[pathRole]);
    return NextResponse.rewrite(target, response);
  }

  if (pathname === "/dashboard" && !isDemo) {
    const rolePath = request.nextUrl.clone();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return NextResponse.redirect(new URL("/login?error=auth-not-configured", request.url));
    const response = NextResponse.next({ request });
    const supabase = createServerClient(url, key, { cookies: { getAll: () => request.cookies.getAll(), setAll: values => values.forEach(({ name, value, options }) => { request.cookies.set(name, value); response.cookies.set(name, value, options); }) } });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.redirect(new URL("/login", request.url));
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    const role = profile?.role as AppRole | undefined;
    if (!role || !routeForRole[role]) return NextResponse.redirect(new URL("/login?error=role-not-set", request.url));
    rolePath.pathname = routeForRole[role];
    rolePath.search = "";
    return NextResponse.redirect(rolePath, response);
  }

  return NextResponse.next();
}

export const config = { matcher: ["/student/:path*", "/startup", "/admin", "/dashboard", "/login", "/signup"] };
