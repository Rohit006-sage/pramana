import { NextRequest, NextResponse } from "next/server";
import { sampleNeeds, needInputSchema } from "@/lib/needs/model";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { getAgentPrincipal } from "@/lib/agents/auth";

export async function GET() {
  const principal = await getAgentPrincipal();
  const supabase = await createSupabaseServerClient();
  if (!supabase || principal?.demo) return NextResponse.json({ data: principal?.role === "admin" ? sampleNeeds : sampleNeeds.filter(need => need.status === "open"), demo: true, role: principal?.role || null });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ data: sampleNeeds.filter(need => need.status === "open"), demo: true, role: null });
  const { data, error } = await supabase.from("needs").select("*, need_skills(skill_name,min_level,is_nice_to_have)").order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Could not load Needs right now." }, { status: 503 });
  return NextResponse.json({ data: data || [], demo: false, role: principal?.role || null });
}

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Publishing requires a signed-in account and Supabase." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to publish a Need." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Send valid form data." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("need" in body)) return NextResponse.json({ error: "Need details are required." }, { status: 400 });
  const parsed = needInputSchema.safeParse(body.need);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Review the Need details." }, { status: 400 });
  const startupId = "startupId" in body && typeof body.startupId === "string" ? body.startupId : null;
  const { data: profile } = await supabase.from("profiles").select("role,mentor_verified_at").eq("id", user.id).single();
  if (!profile || profile.role === "admin") return NextResponse.json({ error: "This account cannot publish Needs." }, { status: 403 });
  if (profile.role === "student" && !profile.mentor_verified_at && ["internship"].includes(parsed.data.type)) return NextResponse.json({ error: "A verified organization must publish internship Needs." }, { status: 403 });
  let status: "draft" | "open" | "pending_approval" = "draft";
  if (profile.role === "startup") {
    if (!startupId) return NextResponse.json({ error: "Choose your company profile." }, { status: 400 });
    const { data: startup } = await supabase.from("startups").select("approval_status").eq("id", startupId).eq("owner_id", user.id).single();
    if (!startup) return NextResponse.json({ error: "Company profile not found." }, { status: 403 });
    status = startup.approval_status === "approved" ? "open" : "pending_approval";
  } else status = "open";

  const need = parsed.data;
  const { data: created, error } = await supabase.from("needs").insert({
    poster_id: user.id, startup_id: profile.role === "startup" ? startupId : null,
    title: need.title, need_type: need.type, description: need.description, scope: need.scope,
    deliverables: need.deliverables, duration: need.duration, weekly_commitment: need.weeklyCommitment,
    work_mode: need.workMode, location: need.location || null, openings: need.openings, deadline: need.deadline || null,
    compensation_type: need.compensationType, compensation_amount: need.compensationAmount ?? null,
    visibility: need.visibility, status, conversion_possible: need.conversionPossible,
  }).select("id").single();
  if (error || !created) return NextResponse.json({ error: "Could not create this Need. Check your company approval and the details." }, { status: 403 });
  const skills = [...need.requiredSkills.map(item => ({ need_id: created.id, skill_name: item.name, min_level: item.minLevel, is_nice_to_have: false })), ...need.niceToHave.map(name => ({ need_id: created.id, skill_name: name, min_level: 1, is_nice_to_have: true }))];
  if (skills.length) {
    const result = await supabase.from("need_skills").insert(skills);
    if (result.error) return NextResponse.json({ id: created.id, status, warning: "Need saved, but skills did not finish saving. Edit the Need to add them." }, { status: 201 });
  }
  return NextResponse.json({ id: created.id, status }, { status: 201 });
}
