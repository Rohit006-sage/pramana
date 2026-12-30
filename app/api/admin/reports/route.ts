import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/api/student-auth";
import { requireSameOrigin } from "@/lib/api/same-origin";

const querySchema = z.object({ status: z.enum(["open", "reviewing", "resolved", "dismissed"]).optional(), cursor: z.string().datetime().optional(), limit: z.coerce.number().int().min(1).max(50).default(20) }).strict();
const updateSchema = z.object({ id: z.string().uuid(), status: z.enum(["reviewing", "resolved", "dismissed"]) }).strict();

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: "Invalid query parameters." }, { status: 400 });
  const { status, cursor, limit } = parsed.data;
  let query = auth.supabase.from("startup_reports").select("id,reason,details,status,created_at,startups!inner(id,name)", { count: "exact" }).order("created_at", { ascending: false }).limit(limit);
  if (status) query = query.eq("status", status);
  if (cursor) query = query.lt("created_at", cursor);
  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: "Could not load the report queue." }, { status: 500 });
  const items = data || [];
  return NextResponse.json({ items, total: count || 0, nextCursor: items.length === limit ? items.at(-1)?.created_at || null : null });
}

export async function PATCH(request: NextRequest) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const body = updateSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Invalid report update." }, { status: 400 });
  const { data, error } = await auth.supabase.from("startup_reports").update({ status: body.data.status }).eq("id", body.data.id).select("id,status").single();
  if (error) return NextResponse.json({ error: "Could not update this report." }, { status: 400 });
  return NextResponse.json(data);
}
