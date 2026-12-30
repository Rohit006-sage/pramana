import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireSameOrigin } from "@/lib/api/same-origin";

const createSchema = z.object({ toUser: z.string().uuid(), needId: z.string().uuid().optional(), type: z.enum(["invite", "request", "intro"]), message: z.string().trim().min(10).max(1000) }).strict();
const statusSchema = z.object({ id: z.string().uuid(), status: z.enum(["accepted", "declined", "withdrawn"]) }).strict();

async function signedIn() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: NextResponse.json({ error: "Connections require Supabase configuration." }, { status: 503 }) } as const;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in to manage connections." }, { status: 401 }) } as const;
  return { supabase, user } as const;
}

export async function GET() {
  const auth = await signedIn();
  if ("error" in auth) return auth.error;
  const { data, error } = await auth.supabase.from("connection_requests").select("id,from_user,to_user,need_id,request_type,message,status,created_at,responded_at,expires_at,needs(title)").order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Could not load connections." }, { status: 503 });
  const rows = await Promise.all((data || []).map(async row => {
    const { data: sender } = await auth.supabase.from("profiles").select("display_name").eq("id", row.from_user).maybeSingle();
    const contacts = row.status === "accepted" ? await auth.supabase.rpc("accepted_connection_contacts", { p_connection_id: row.id }) : { data: [] };
    return { ...row, direction: row.to_user === auth.user.id ? "incoming" : "outgoing", fromName: sender?.display_name || "Pramana member", contacts: contacts.data || [] };
  }));
  return NextResponse.json({ data: rows });
}

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await signedIn();
  if ("error" in auth) return auth.error;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Send valid request details." }, { status: 400 }); }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Check the request details." }, { status: 400 });
  if (parsed.data.needId) {
    const { data: need } = await auth.supabase.from("needs").select("id,status,poster_id").eq("id", parsed.data.needId).maybeSingle();
    if (!need || need.status !== "open") return NextResponse.json({ error: "That Need is no longer open." }, { status: 404 });
    if (parsed.data.type === "invite" && need.poster_id !== auth.user.id) return NextResponse.json({ error: "Only the Need owner can send invitations." }, { status: 403 });
    if (parsed.data.type === "request" && need.poster_id !== parsed.data.toUser) return NextResponse.json({ error: "Requests must be addressed to the Need owner." }, { status: 400 });
  }
  const { data, error } = await auth.supabase.from("connection_requests").insert({ from_user: auth.user.id, to_user: parsed.data.toUser, need_id: parsed.data.needId || null, request_type: parsed.data.type, message: parsed.data.message }).select("id,status").single();
  if (error) return NextResponse.json({ error: error.message.includes("limit") ? "Daily request limit reached. Try again tomorrow." : "Could not send the request. Check profile visibility and request status." }, { status: 409 });
  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await signedIn();
  if ("error" in auth) return auth.error;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Send valid update details." }, { status: 400 }); }
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid connection status." }, { status: 400 });
  const { data, error } = await auth.supabase.from("connection_requests").update({ status: parsed.data.status, responded_at: new Date().toISOString() }).eq("id", parsed.data.id).eq("status", "pending").select("id,status,from_user,to_user").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "This request is no longer available to update." }, { status: 409 });
  return NextResponse.json({ id: data.id, status: data.status });
}
