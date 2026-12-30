import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/api/student-auth";
import { requireSameOrigin } from "@/lib/api/same-origin";
import { normalizeWebsiteDomain, parseOutreachCsv } from "@/lib/outreach";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type OutreachSupabase = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

const sourceSchema = z.enum(["aic_ace", "alumni", "student_referral", "faculty", "manual"]);
const statusSchema = z.enum(["target", "invited", "opened", "signed_up", "approved", "posted_need", "hired_intern", "declined"]);
const prospectSchema = z.object({ name: z.string().trim().min(2).max(120), website: z.string().trim().max(500).optional().default(""), industry: z.string().trim().max(80).optional().default("Other"), stage: z.string().trim().max(60).optional().default(""), source: sourceSchema.default("manual"), business_contact_name: z.string().trim().max(120).optional().default(""), business_contact_email: z.string().trim().max(254).optional().default("") }).strict();
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), prospect: prospectSchema }).strict(),
  z.object({ action: z.literal("import"), csv: z.string().min(1).max(1_000_000) }).strict(),
  z.object({ action: z.literal("mark_sent"), prospect_id: z.string().uuid(), channel: z.enum(["email", "whatsapp", "call", "meeting"]), template_id: z.string().uuid().nullable().optional(), summary: z.string().trim().max(2000).optional().default("") }).strict(),
  z.object({ action: z.literal("update_status"), prospect_id: z.string().uuid(), status: statusSchema }).strict(),
  z.object({ action: z.literal("add_dnc"), contact_type: z.enum(["email", "domain"]), contact_value: z.string().trim().min(3).max(254), reason: z.string().trim().max(500).optional().default("") }).strict(),
  z.object({ action: z.literal("remove_dnc"), id: z.string().uuid() }).strict(),
]);
const templateSchema = z.object({ id: z.string().uuid(), name: z.string().trim().min(2).max(100), channel: z.enum(["email", "whatsapp", "linkedin"]), purpose: z.enum(["first_invite", "follow_up", "how_it_works", "thank_you"]), subject: z.string().max(200), body: z.string().min(1).max(5000) }).strict();

async function isBlocked(supabase: OutreachSupabase, email: string, domain: string) {
  if (email) {
    const { data } = await supabase.from("do_not_contact").select("id").eq("contact_type", "email").eq("normalized_value", email.toLowerCase()).maybeSingle();
    if (data) return true;
  }
  if (domain) {
    const { data } = await supabase.from("do_not_contact").select("id").eq("contact_type", "domain").eq("normalized_value", domain.toLowerCase()).maybeSingle();
    if (data) return true;
  }
  return false;
}

async function saveProspect(supabase: OutreachSupabase, userId: string, input: z.infer<typeof prospectSchema>) {
  const domain = input.website ? normalizeWebsiteDomain(input.website) : "";
  const email = input.business_contact_email.toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid business contact email.");
  if (domain) {
    const { data: duplicate } = await supabase.from("startup_prospects").select("id").eq("website_domain", domain).maybeSingle();
    if (duplicate) return { duplicate: true, id: duplicate.id };
  }
  const blocked = await isBlocked(supabase, email, domain);
  const { data, error } = await supabase.from("startup_prospects").insert({ ...input, website: input.website || null, website_domain: domain || null, business_contact_name: input.business_contact_name || null, business_contact_email: email || null, status: blocked ? "do_not_contact" : "target", owner_admin_id: userId }).select("*").single();
  if (error) {
    if (error.code === "23505") return { duplicate: true, id: null };
    throw new Error("Could not save this prospect.");
  }
  return { duplicate: false, data };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const params = request.nextUrl.searchParams;
  const allowedStatus = statusSchema.safeParse(params.get("status"));
  if (params.has("status") && !allowedStatus.success && params.get("status") !== "do_not_contact") return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  let query = auth.supabase.from("startup_prospects").select("*, outreach_log(id,channel,summary,created_at,sent_by), referrals(id,referrer_user_id,note,created_at)").order("updated_at", { ascending: false }).limit(500);
  if (params.has("status")) query = query.eq("status", params.get("status"));
  if (params.has("source")) {
    const parsed = sourceSchema.safeParse(params.get("source"));
    if (!parsed.success) return NextResponse.json({ error: "Invalid source filter." }, { status: 400 });
    query = query.eq("source", parsed.data);
  }
  if (params.get("industry")) query = query.eq("industry", params.get("industry"));
  const [prospects, templates, dnc] = await Promise.all([
    query,
    auth.supabase.from("outreach_templates").select("*").order("purpose"),
    auth.supabase.from("do_not_contact").select("id,contact_type,contact_value,reason,created_at").order("created_at", { ascending: false }),
  ]);
  if (prospects.error || templates.error || dnc.error) return NextResponse.json({ error: "Could not load the outreach workspace. Apply the startup outreach migration first." }, { status: 503 });
  const items = prospects.data || [];
  const counts = Object.fromEntries(["target", "invited", "opened", "signed_up", "approved", "posted_need", "hired_intern", "declined", "do_not_contact"].map(status => [status, items.filter((item: { status: string }) => item.status === status).length]));
  return NextResponse.json({ items, templates: templates.data || [], doNotContact: dnc.data || [], counts, capped: items.length === 500 });
}

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid outreach request." }, { status: 400 });
  try {
    const input = parsed.data;
    if (input.action === "create") {
      const saved = await saveProspect(auth.supabase, auth.userId, input.prospect);
      return NextResponse.json(saved, { status: saved.duplicate ? 200 : 201 });
    }
    if (input.action === "import") {
      let rows;
      try { rows = parseOutreachCsv(input.csv); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "CSV could not be parsed." }, { status: 400 }); }
      let imported = 0, duplicates = 0, blocked = 0;
      for (const row of rows) {
        const valid = prospectSchema.safeParse(row);
        if (!valid.success) return NextResponse.json({ error: `Invalid CSV row: ${valid.error.issues[0]?.message || "check the values."}` }, { status: 400 });
        const result = await saveProspect(auth.supabase, auth.userId, valid.data);
        if (result.duplicate) duplicates++;
        else { imported++; if (result.data.status === "do_not_contact") blocked++; }
      }
      return NextResponse.json({ imported, duplicates, blocked });
    }
    if (input.action === "mark_sent") {
      const { data: prospect, error: loadError } = await auth.supabase.from("startup_prospects").select("id,business_contact_email,website_domain,status").eq("id", input.prospect_id).single();
      if (loadError || !prospect) return NextResponse.json({ error: "Prospect not found." }, { status: 404 });
      if (prospect.status === "do_not_contact" || await isBlocked(auth.supabase, prospect.business_contact_email || "", prospect.website_domain || "")) return NextResponse.json({ error: "This contact is on the do-not-contact list. No outreach was logged." }, { status: 409 });
      const { error } = await auth.supabase.from("outreach_log").insert({ prospect_id: input.prospect_id, channel: input.channel, template_id: input.template_id || null, summary: input.summary, sent_by: auth.userId });
      if (error) return NextResponse.json({ error: "Could not log the outreach action." }, { status: 400 });
      if (prospect.status === "target") await auth.supabase.from("startup_prospects").update({ status: "invited" }).eq("id", input.prospect_id);
      return NextResponse.json({ ok: true, note: "Log records an action you say you completed; Pramana did not send a message." });
    }
    if (input.action === "update_status") {
      const { data, error } = await auth.supabase.from("startup_prospects").update({ status: input.status }).eq("id", input.prospect_id).select("id,status").single();
      if (error || !data) return NextResponse.json({ error: "Could not update this prospect." }, { status: 400 });
      return NextResponse.json(data);
    }
    if (input.action === "add_dnc") {
      let value = input.contact_value.toLowerCase();
      if (input.contact_type === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      } else {
        try { value = normalizeWebsiteDomain(value); } catch { return NextResponse.json({ error: "Enter a valid public company domain." }, { status: 400 }); }
      }
      const { data, error } = await auth.supabase.from("do_not_contact").upsert({ contact_type: input.contact_type, contact_value: value, normalized_value: value, reason: input.reason, created_by: auth.userId }, { onConflict: "contact_type,normalized_value" }).select("id,contact_type,contact_value,reason,created_at").single();
      if (error) return NextResponse.json({ error: "Could not update the do-not-contact list." }, { status: 400 });
      return NextResponse.json(data);
    }
    const { error } = await auth.supabase.from("do_not_contact").delete().eq("id", input.id);
    if (error) return NextResponse.json({ error: "Could not remove this do-not-contact entry." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Outreach request failed." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const parsed = templateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid template update." }, { status: 400 });
  const { id, ...update } = parsed.data;
  const { data, error } = await auth.supabase.from("outreach_templates").update({ ...update, updated_by: auth.userId, updated_at: new Date().toISOString() }).eq("id", id).select("*").single();
  if (error || !data) return NextResponse.json({ error: "Could not update this template." }, { status: 400 });
  return NextResponse.json(data);
}
