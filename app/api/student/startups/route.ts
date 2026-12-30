import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStudent } from "@/lib/api/student-auth";
import { scoreMatch, type Internship } from "@/lib/demo";

const filtersSchema = z.object({ industry: z.string().max(80).optional(), stage: z.string().max(80).optional(), affiliation: z.enum(["college", "external"]).optional(), workMode: z.string().max(40).optional(), domain: z.string().max(80).optional(), hiringNow: z.coerce.boolean().optional() }).strict();
const querySchema = z.object({ tab: z.enum(["Connected", "Applied", "Invited", "Working with", "Saved", "Discover"]).default("Connected"), q: z.string().trim().max(120).default(""), sort: z.enum(["recent", "name", "match"]).default("recent"), cursor: z.string().datetime().optional(), limit: z.coerce.number().int().min(1).max(50).default(20), filters: z.string().max(500).optional() }).strict();

const statusFromDb: Record<string, string> = { applied: "Applied", shortlisted: "Shortlisted", interview: "Interview", selected: "Selected", in_progress: "In Progress", completed: "Completed", rejected: "Rejected" };

export async function GET(request: NextRequest) {
  const auth = await requireStudent();
  if ("response" in auth) return auth.response;
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: "Invalid query parameters.", issues: parsed.error.flatten() }, { status: 400 });
  const { tab, q, sort, cursor, limit } = parsed.data;
  let filters: z.infer<typeof filtersSchema> = {};
  if (parsed.data.filters) {
    try {
      const result = filtersSchema.safeParse(JSON.parse(parsed.data.filters));
      if (!result.success) return NextResponse.json({ error: "Invalid discovery filters." }, { status: 400 });
      filters = result.data;
    } catch { return NextResponse.json({ error: "Filters must be valid JSON." }, { status: 400 }); }
  }

  const { data: startups, error: startupError } = await auth.supabase.from("startups").select("id,name,slug,logo_url,website,industry,stage,is_college_startup,team_size,founder_name,mentor_name,description,approval_status,internships(id,title,description,required_skills,duration_weeks,work_mode,stipend_type,status,deadline,match_score)").eq("approval_status", "approved");
  if (startupError) return NextResponse.json({ error: "Could not load verified startups." }, { status: 500 });
  const { data: studentProfile } = await auth.supabase.from("profiles").select("skills,interests,work_modes,availability_hours").eq("id", auth.userId).single();
  const studentSkills = Array.isArray(studentProfile?.skills) ? studentProfile.skills.filter((skill): skill is string => typeof skill === "string") : [];
  const [{ data: applications, error: applicationError }, { data: invitations, error: invitationError }, { data: savedRows, error: savedError }] = await Promise.all([
    auth.supabase.from("applications").select("id,status,created_at,match_score,internships(id,startup_id,title,description,duration_weeks,work_mode,stipend_type,required_skills,deadline)").eq("student_id", auth.userId).order("created_at", { ascending: false }),
    auth.supabase.from("invitations").select("id,startup_id,internship_id,status,message,created_at").eq("student_id", auth.userId).order("created_at", { ascending: false }),
    auth.supabase.from("student_saved_startups").select("startup_id,created_at").eq("student_id", auth.userId).order("created_at", { ascending: false }),
  ]);
  if (applicationError || invitationError || savedError) return NextResponse.json({ error: "Could not load your startup connections." }, { status: 500 });

  const appRows = applications || [];
  const inviteRows = invitations || [];
  const saved = new Set((savedRows || []).map(row => row.startup_id));
  const appByStartup = new Map<string, typeof appRows[number]>();
  for (const application of appRows) {
    const role = Array.isArray(application.internships) ? application.internships[0] : application.internships;
    if (role?.startup_id && !appByStartup.has(role.startup_id)) appByStartup.set(role.startup_id, application);
  }
  const inviteByStartup = new Map<string, typeof inviteRows[number]>();
  for (const invite of inviteRows) if (!inviteByStartup.has(invite.startup_id)) inviteByStartup.set(invite.startup_id, invite);

  const { data: engagements, error: engagementError } = await auth.supabase.from("engagements").select("id,completed_at,application_id,certificates(certificate_id),applications!inner(student_id,internship_id,internships(startup_id,title,duration_weeks,work_mode,stipend_type,required_skills))").eq("applications.student_id", auth.userId);
  if (engagementError) return NextResponse.json({ error: "Could not load internship history." }, { status: 500 });
  const engagementByStartup = new Map<string, { done: boolean; certificate?: string }>();
  for (const engagement of engagements || []) {
    const application = Array.isArray(engagement.applications) ? engagement.applications[0] : engagement.applications;
    const role = application && (Array.isArray(application.internships) ? application.internships[0] : application.internships);
    const certificate = Array.isArray(engagement.certificates) ? engagement.certificates[0] : engagement.certificates;
    if (role?.startup_id) engagementByStartup.set(role.startup_id, { done: Boolean(engagement.completed_at), certificate: certificate?.certificate_id });
  }

  const records = (startups || []).map(startup => {
    const application = appByStartup.get(startup.id);
    const invite = inviteByStartup.get(startup.id);
    const engagement = engagementByStartup.get(startup.id);
    const isSaved = saved.has(startup.id);
    const rawStatus = engagement ? engagement.done ? "completed" : "in_progress" : invite?.status === "pending" ? "invited" : invite?.status === "accepted" && !application ? "applied" : application?.status;
    const status = rawStatus === "invited" ? "Invited" : statusFromDb[rawStatus || ""] || (isSaved ? "Saved" : null);
    const roleRow = (startup.internships || []).find(item => item.status === "approved") || (startup.internships || [])[0];
    const appRole = application && (Array.isArray(application.internships) ? application.internships[0] : application.internships);
    const invRole = invite?.internship_id ? (startup.internships || []).find(item => item.id === invite.internship_id) : null;
    const relevantRole = appRole || invRole || roleRow;
    const roleMode = relevantRole?.work_mode === "on_site" ? "On-site" : relevantRole?.work_mode ? relevantRole.work_mode[0].toUpperCase() + relevantRole.work_mode.slice(1) : "Remote";
    const matchJob: Internship | undefined = relevantRole ? { id: Number(relevantRole.id) || 0, company: startup.name, mark: startup.name.slice(0, 2).toUpperCase(), color: "lime", industry: startup.industry, title: relevantRole.title, skills: relevantRole.required_skills || [], duration: `${relevantRole.duration_weeks} weeks`, mode: roleMode, stipend: relevantRole.stipend_type, hours: studentProfile?.availability_hours || 12, openings: 1, verified: true, interests: [], description: relevantRole.description || startup.description, deadline: relevantRole.deadline || "" } : undefined;
    const match = matchJob ? scoreMatch(matchJob, studentSkills) : null;
    const createdAt = [application?.created_at, invite?.created_at, savedRows?.find(row => row.startup_id === startup.id)?.created_at].filter(Boolean).sort().at(-1) || new Date(0).toISOString();
    return {
      id: startup.id, name: startup.name, mark: startup.name.split(/\s+/).map((word: string) => word[0]).join("").slice(0, 2).toUpperCase(), industry: startup.industry, stage: startup.stage || "Early stage", teamSize: startup.team_size || "Team size not listed", description: startup.description, website: startup.website || "", verified: true, collegeStartup: startup.is_college_startup, founder: startup.founder_name || "", mentor: startup.mentor_name || "", status, activity: createdAt, connected: Boolean(application || invite || engagement || isSaved), saved: isSaved, hiring: Boolean((startup.internships || []).some((item: { status: string }) => item.status === "approved")), domain: relevantRole?.required_skills?.[0] || "General", mode: roleMode, internship: relevantRole ? { title: relevantRole.title, duration: `${relevantRole.duration_weeks} weeks`, mode: roleMode, stipendType: relevantRole.stipend_type, skills: relevantRole.required_skills || [], certificate: engagement?.certificate } : undefined, invitationPending: invite?.status === "pending", invitationId: invite?.status === "pending" ? invite.id : undefined, matchScore: match?.total ?? application?.match_score ?? null, matchReason: match?.reason, missingSkills: match?.missing || [], history: [] as { title: string; when: string; detail: string }[], createdAt,
    };
  }).filter(startup => {
    if (tab === "Discover" && startup.connected) return false;
    if (tab !== "Discover" && !startup.connected) return false;
    if (tab === "Applied" && !["Applied", "Shortlisted", "Interview", "Selected", "Rejected"].includes(startup.status || "")) return false;
    if (tab === "Invited" && startup.status !== "Invited") return false;
    if (tab === "Working with" && !["In Progress", "Completed"].includes(startup.status || "")) return false;
    if (tab === "Saved" && !startup.saved) return false;
    if (q && !`${startup.name} ${startup.industry} ${startup.stage} ${startup.description}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (filters.industry && startup.industry !== filters.industry) return false;
    if (filters.stage && startup.stage !== filters.stage) return false;
    if (filters.affiliation && startup.collegeStartup !== (filters.affiliation === "college")) return false;
    if (filters.workMode && startup.mode !== filters.workMode) return false;
    if (filters.domain && startup.domain !== filters.domain) return false;
    if (filters.hiringNow && !startup.hiring) return false;
    return true;
  });
  records.sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "match" ? (b.matchScore || 0) - (a.matchScore || 0) : b.createdAt.localeCompare(a.createdAt));
  const afterCursor = cursor ? records.filter(item => item.createdAt < cursor) : records;
  const items = afterCursor.slice(0, limit);
  const nextCursor = afterCursor.length > limit ? items.at(-1)?.createdAt || null : null;
  return NextResponse.json({ items, nextCursor, total: records.length });
}
