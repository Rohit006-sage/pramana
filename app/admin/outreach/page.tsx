import "../admin.css";
import "./outreach.css";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OutreachPortal from "@/components/OutreachPortal";
import { demoCookieName, isDemoMode, verifyDemoToken } from "@/lib/auth/demo-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminOutreachPage() {
  const role = isDemoMode() ? await verifyDemoToken((await cookies()).get(demoCookieName)?.value) : null;
  if (role === "admin") return <OutreachPortal demo />;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?role=admin");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?role=admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/login?role=admin&error=wrong-role");
  return <OutreachPortal demo={false} />;
}
