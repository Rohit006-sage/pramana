import { NextResponse } from "next/server";
import { samplePeople } from "@/lib/needs/model";
import { getAgentPrincipal } from "@/lib/agents/auth";

export async function GET() {
  const principal = await getAgentPrincipal();
  if (!principal || principal.demo || !principal.supabase) return NextResponse.json({ data: samplePeople.filter(person => person.visibility === "visible"), demo: true });
  const { data, error } = await principal.supabase.from("people_directory").select("id,display_name,department,year_of_study,skills,availability_hours,work_modes,verified_projects,certificates").limit(100);
  if (error) return NextResponse.json({ error: "Could not load the verified people directory." }, { status: 503 });
  const people = (data || []).map(row => {
    const rawSkills: unknown = row.skills;
    const skills = Array.isArray(rawSkills) ? rawSkills.map(item => typeof item === "string" ? item : item && typeof item === "object" && "name" in item ? String(item.name) : "").filter(Boolean) : [];
    const verifiedProjects = Number(row.verified_projects) || 0;
    const trust = Math.min(99, 60 + verifiedProjects * 7 + (Number(row.certificates) || 0) * 4);
    return { id: row.id, name: row.display_name, department: row.department || "Department not listed", year: Number(row.year_of_study) || 1, skills, verifiedSkills: skills, projects: verifiedProjects, trust, availability: Number(row.availability_hours) || 0, workModes: row.work_modes || [], visibility: "visible" as const };
  });
  return NextResponse.json({ data: people, demo: false });
}
