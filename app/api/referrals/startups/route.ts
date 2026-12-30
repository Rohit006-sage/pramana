import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAgentPrincipal } from "@/lib/agents/auth";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { normalizeWebsiteDomain } from "@/lib/outreach";

const schema = z.object({ name: z.string().trim().min(2).max(120), website: z.string().trim().max(500).optional().default(""), industry: z.string().trim().max(80).optional().default("Other"), contactName: z.string().trim().max(120).optional().default(""), contactEmail: z.string().trim().email().max(254), note: z.string().trim().max(1000).optional().default("") }).strict();

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const principal = await getAgentPrincipal();
  if (!principal) return NextResponse.json({ error: "Sign in before referring a startup." }, { status: 401 });
  if (principal.demo || !principal.supabase) return NextResponse.json({ error: "Cookie-demo referrals are local to this browser. Use a real Supabase account for admin review." }, { status: 409 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the company and business contact fields." }, { status: 400 });
  let domain = "";
  if (parsed.data.website) {
    try { domain = normalizeWebsiteDomain(parsed.data.website); }
    catch { return NextResponse.json({ error: "Enter a valid public company website." }, { status: 400 }); }
  }
  const { error } = await principal.supabase.rpc("submit_startup_referral", {
    p_name: parsed.data.name,
    p_website: parsed.data.website || "",
    p_website_domain: domain,
    p_industry: parsed.data.industry || "Other",
    p_contact_name: parsed.data.contactName,
    p_contact_email: parsed.data.contactEmail.toLowerCase(),
    p_note: parsed.data.note,
  });
  if (error) {
    const message = error.message.toLowerCase().includes("opted out") ? "This contact is on the do-not-contact list, so no referral was created." : "Could not submit this referral. Check the details and try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  return NextResponse.json({ ok: true, message: "Referral sent to the placement team for review. Pramana did not contact the company." }, { status: 201 });
}
