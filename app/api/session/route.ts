import { NextResponse } from "next/server";
import { getAgentPrincipal } from "@/lib/agents/auth";

export async function GET() {
  const principal = await getAgentPrincipal();
  if (!principal) return NextResponse.json({ role: null, demo: false });
  if (principal.demo) return NextResponse.json({ role: principal.role, demo: true, displayName: principal.role === "student" ? "Arjun Menon" : principal.role === "startup" ? "Riya Sharma" : "Placement team", startupApproved: principal.role === "startup" });
  const { data: profile } = await principal.supabase!.from("profiles").select("display_name,mentor_verified_at,department,year_of_study,skills,availability_hours,work_modes").eq("id", principal.userId!).single();
  let startupApproved = false;
  if (principal.role === "startup") {
    const { data: startup } = await principal.supabase!.from("startups").select("approval_status").eq("owner_id", principal.userId!).maybeSingle();
    startupApproved = startup?.approval_status === "approved";
  }
  return NextResponse.json({ role: principal.role, demo: false, displayName: profile?.display_name || "Pramana member", mentorVerified: Boolean(profile?.mentor_verified_at), startupApproved, viewer: profile ? { id:principal.userId,name:profile.display_name,department:profile.department,year:profile.year_of_study,skills:profile.skills,availability:profile.availability_hours,workModes:profile.work_modes } : null });
}
