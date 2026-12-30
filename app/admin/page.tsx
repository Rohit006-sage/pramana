import "./admin.css";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminPortal from "@/components/AdminPortal";
import { demoCookieName, isDemoMode, verifyDemoToken } from "@/lib/auth/demo-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const demoRole = isDemoMode() ? await verifyDemoToken((await cookies()).get(demoCookieName)?.value) : null;
  if (demoRole === "admin") return <AdminPortal />;

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?role=admin");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?role=admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/login?role=admin&error=wrong-role");
  return <AdminPortal />;
}
