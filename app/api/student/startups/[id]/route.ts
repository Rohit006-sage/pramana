import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStudent } from "@/lib/api/student-auth";

const idSchema = z.string().uuid();

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireStudent();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return NextResponse.json({ error: "Invalid startup id." }, { status: 400 });
  const { data: startup, error } = await auth.supabase.from("startups").select("id,name,slug,logo_url,website,industry,stage,is_college_startup,team_size,founder_name,mentor_name,description,approval_status,internships(id,title,description,required_skills,duration_weeks,work_mode,stipend_type,stipend_amount,status,deadline)").eq("id", id).eq("approval_status", "approved").single();
  if (error || !startup) return NextResponse.json({ error: "Verified startup not found." }, { status: 404 });
  const [{ data: applications }, { data: invitations }, { data: saved }, { data: engagements }, { data: outcomes }] = await Promise.all([
    auth.supabase.from("applications").select("id,status,created_at,match_score,internships!inner(id,startup_id,title)").eq("student_id", auth.userId).eq("internships.startup_id", id).order("created_at", { ascending: false }),
    auth.supabase.from("invitations").select("id,status,message,created_at,responded_at").eq("student_id", auth.userId).eq("startup_id", id).order("created_at", { ascending: false }),
    auth.supabase.from("student_saved_startups").select("created_at").eq("student_id", auth.userId).eq("startup_id", id).maybeSingle(),
    auth.supabase.from("engagements").select("id,completed_at,started_on,ended_on,certificates(certificate_id,issued_at),applications!inner(student_id,internships!inner(startup_id,title))").eq("applications.student_id", auth.userId).eq("applications.internships.startup_id", id),
    auth.supabase.rpc("get_startup_outcome_summary", { target_startup_id: id }),
  ]);
  const events = [
    ...(applications || []).map(item => ({ title: `Application ${item.status.replaceAll("_", " ")}`, when: item.created_at, detail: "Your application and shared Skill Passport." })),
    ...(invitations || []).map(item => ({ title: `Invitation ${item.status}`, when: item.responded_at || item.created_at, detail: item.message || "A startup invitation." })),
    ...(engagements || []).flatMap(item => {
      const certificateRows = Array.isArray(item.certificates) ? item.certificates : item.certificates ? [item.certificates] : [];
      return [
        { title: item.completed_at ? "Internship completed" : "Internship in progress", when: item.completed_at || item.started_on || "", detail: "Internship engagement status." },
        ...certificateRows.map(certificate => ({ title: "Verified certificate issued", when: certificate.issued_at || item.completed_at || "", detail: `Certificate ${certificate.certificate_id} is available to verify.` })),
      ];
    }),
    ...(saved ? [{ title: "Startup saved", when: saved.created_at, detail: "You saved this startup." }] : []),
  ].sort((a, b) => b.when.localeCompare(a.when));
  const latestApplication = applications?.[0];
  const latestInvitation = invitations?.[0];
  const currentStatus = (engagements || []).some(item => item.completed_at) ? "Completed" : (engagements || []).length ? "In Progress" : latestApplication?.status || (latestInvitation?.status === "pending" ? "Invited" : latestInvitation?.status === "accepted" ? "Applied" : saved ? "Saved" : null);
  const outcome = Array.isArray(outcomes) ? outcomes[0] : outcomes;
  const certificates = (engagements || []).flatMap(item => Array.isArray(item.certificates) ? item.certificates : item.certificates ? [item.certificates] : []);
  return NextResponse.json({ startup, history: events, saved: Boolean(saved), status: currentStatus, invitationId: latestInvitation?.status === "pending" ? latestInvitation.id : undefined, invitationPending: latestInvitation?.status === "pending", certificateId: certificates[0]?.certificate_id, outcomes: { completedInternships: outcome?.completed_count || 0, convertedToFullTime: outcome?.converted_count || 0, averageRating: outcome?.average_rating || null } });
}
