import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAgentPrincipal } from "@/lib/agents/auth";
import { requireSameOrigin } from "@/lib/api/same-origin";

export async function GET() {
  const principal = await getAgentPrincipal();
  if (!principal || principal.role !== "admin" || !principal.supabase) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const [control, runs] = await Promise.all([
    principal.supabase.from("agent_config").select("enabled,updated_at").eq("singleton", true).maybeSingle(),
    principal.supabase.from("agent_runs").select("agent_name,used_fallback,created_at").order("created_at", { ascending: false }).limit(500),
  ]);
  if (control.error || runs.error) return NextResponse.json({ error: "Agent settings are unavailable until the network migration is applied." }, { status: 503 });
  const summary = (runs.data || []).reduce<Record<string, { runs: number; fallbacks: number }>>((stats, row) => {
    stats[row.agent_name] ||= { runs: 0, fallbacks: 0 };
    stats[row.agent_name].runs += 1;
    if (row.used_fallback) stats[row.agent_name].fallbacks += 1;
    return stats;
  }, {});
  return NextResponse.json({ enabled: Boolean(control.data?.enabled), environmentAllowsAgents: process.env.AGENTS_ENABLED === "true", usage: summary });
}

export async function PATCH(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const principal = await getAgentPrincipal();
  if (!principal || principal.role !== "admin" || !principal.supabase || !principal.userId) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Send valid settings." }, { status: 400 }); }
  const parsed = z.object({ enabled: z.boolean() }).strict().safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Choose whether agents should be enabled." }, { status: 400 });
  const { error } = await principal.supabase.from("agent_config").update({ enabled: parsed.data.enabled, updated_by: principal.userId, updated_at: new Date().toISOString() }).eq("singleton", true);
  if (error) return NextResponse.json({ error: "Could not update agent controls. Apply the network migration first." }, { status: 503 });
  return NextResponse.json({ enabled: parsed.data.enabled, environmentAllowsAgents: process.env.AGENTS_ENABLED === "true" });
}
