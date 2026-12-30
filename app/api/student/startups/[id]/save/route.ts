import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStudent } from "@/lib/api/student-auth";
import { requireSameOrigin } from "@/lib/api/same-origin";

const idSchema = z.string().uuid();

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireStudent();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid startup id." }, { status: 400 });
  const { error } = await auth.supabase.from("student_saved_startups").upsert({ student_id: auth.userId, startup_id: id }, { onConflict: "student_id,startup_id", ignoreDuplicates: true });
  if (error) return NextResponse.json({ error: "Could not save this startup." }, { status: 400 });
  return NextResponse.json({ saved: true });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const auth = await requireStudent();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid startup id." }, { status: 400 });
  const { error } = await auth.supabase.from("student_saved_startups").delete().eq("student_id", auth.userId).eq("startup_id", id);
  if (error) return NextResponse.json({ error: "Could not remove this startup." }, { status: 400 });
  return NextResponse.json({ saved: false });
}
