import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAgentPrincipal } from "@/lib/agents/auth";
import { requireSameOrigin } from "@/lib/api/same-origin";

export async function PATCH(request: NextRequest, context: { params: Promise<{ needId: string }> }) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const principal = await getAgentPrincipal();
  if (!principal || principal.role !== "admin" || !principal.supabase) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Send a review decision." }, { status: 400 }); }
  const parsed = z.object({ decision: z.enum(["approve", "close"]), reason: z.string().trim().min(10).max(500) }).strict().safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Add a short reason before saving the review." }, { status: 400 });
  const { needId } = await context.params;
  const { data, error } = await principal.supabase.from("needs").update({ status: parsed.data.decision === "approve" ? "open" : "closed", updated_at: new Date().toISOString() }).eq("id", needId).eq("status", "pending_approval").select("id,status").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "This Need is no longer awaiting review." }, { status: 409 });
  return NextResponse.json({ id: data.id, status: data.status, reviewNote: parsed.data.reason });
}
