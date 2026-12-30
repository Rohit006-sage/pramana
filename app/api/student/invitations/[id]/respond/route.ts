import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStudent } from "@/lib/api/student-auth";
import { requireSameOrigin } from "@/lib/api/same-origin";

const responseSchema = z.object({ response: z.enum(["accepted", "declined"]) }).strict();
const idSchema = z.string().uuid();

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireStudent();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid invitation id." }, { status: 400 });
  const body = responseSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Choose accept or decline." }, { status: 400 });
  const { data, error } = await auth.supabase.from("invitations").update({ status: body.data.response, responded_at: new Date().toISOString() }).eq("id", id).eq("student_id", auth.userId).eq("status", "pending").select("id,status").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Invitation is unavailable or already answered." }, { status: 404 });
  return NextResponse.json({ id: data.id, status: data.status });
}
