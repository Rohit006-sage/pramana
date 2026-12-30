import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStudent } from "@/lib/api/student-auth";
import { requireSameOrigin } from "@/lib/api/same-origin";

const idSchema = z.string().uuid();
const reportSchema = z.object({ reason: z.enum(["non_payment", "fake_posting", "exploitation", "inappropriate_behaviour", "other"]), details: z.string().trim().max(1500).default("") }).strict();

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireStudent();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid startup id." }, { status: 400 });
  const body = reportSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Review the report details and try again." }, { status: 400 });
  const { data, error } = await auth.supabase.from("startup_reports").insert({ student_id: auth.userId, startup_id: id, ...body.data }).select("id,status,created_at").single();
  if (error) return NextResponse.json({ error: "Could not submit this report." }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}
