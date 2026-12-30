import "server-only";

import { cookies } from "next/headers";
import { demoCookieName, isDemoMode, verifyDemoToken, type AppRole } from "@/lib/auth/demo-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getAgentPrincipal() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (profile?.role) return { userId: user.id, role: profile.role as AppRole, supabase, demo: false };
    }
  }
  if (isDemoMode()) {
    const store = await cookies();
    const role = await verifyDemoToken(store.get(demoCookieName)?.value);
    if (role) return { userId: null, role, supabase: null, demo: true };
  }
  return null;
}
