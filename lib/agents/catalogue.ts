import { z } from "zod";
import { needTypes, sampleNeeds, samplePeople, scorePersonForNeed, type Need, type NeedType } from "@/lib/needs/model";
import type { AgentName } from "@/lib/agents/runtime";

const knownSkills = ["React", "TypeScript", "Python", "Machine Learning", "Node.js", "PostgreSQL", "Solidity", "Figma", "UX Research", "Accessibility", "Analytics", "SQL", "Computer Vision", "Natural Language Processing", "Frontend", "Data visualization", "Research", "Writing"];
const needInput = z.object({ description: z.string().trim().min(8).max(2000), posterType: z.enum(["student", "startup", "mentor", "faculty", "alumni"]), needType: z.enum(needTypes).optional() }).strict();
const needOutput = z.object({ title: z.string().min(4).max(120), type: z.enum(needTypes), requiredSkills: z.array(z.object({ name: z.string(), minLevel: z.number().int().min(1).max(5) })).max(12), niceToHave: z.array(z.string()).max(12), scope: z.string().max(1200), deliverables: z.array(z.string()).max(12), duration: z.string().max(60), weeklyCommitment: z.number().int().min(0).max(80), workMode: z.enum(["remote", "hybrid", "on_site", "flexible"]), suggestedCompensationType: z.enum(["paid", "unpaid", "performance_based", "not_applicable"]), milestones: z.array(z.object({ week: z.number().int().min(1).max(52), title: z.string().min(2).max(100) })).max(12) });
const searchInput = z.object({ query: z.string().trim().min(1).max(300) }).strict();
const searchOutput = z.object({ skills: z.array(z.string()).max(12), mode: z.enum(["remote", "hybrid", "on_site", "flexible"]).nullable(), availability: z.number().int().min(0).max(80).nullable(), verifiedProjects: z.boolean().nullable(), department: z.string().max(80).nullable(), year: z.number().int().min(1).max(8).nullable(), type: z.enum(needTypes).nullable() });
const explainerInput = z.object({ score: z.number().min(0).max(100), matched: z.array(z.string()).max(20), missing: z.array(z.string()).max(20), availabilityFit: z.number().min(0).max(100), evidenceFit: z.number().min(0).max(100) }).strict();
const explainerOutput = z.object({ why: z.string().min(8).max(400), missingSkills: z.array(z.string()).max(12), howToImprove: z.array(z.string().min(4).max(180)).max(5) });
const evidenceInput = z.object({ repositoryUrl: z.string().url().max(500), demoUrl: z.string().url().max(500).optional() }).strict();
const evidenceOutput = z.object({ techStack: z.array(z.string()).max(20), activitySummary: z.string().max(500), readmeQuality: z.enum(["low", "medium", "high", "unknown"]), demoStatus: z.enum(["reachable", "not_checked", "unavailable", "invalid"]), flags: z.array(z.string()).max(10), notes: z.string().max(500), facts: z.object({ commits: z.number().int().nonnegative().nullable(), contributors: z.number().int().nonnegative().nullable(), lastCommit: z.string().nullable() }) });
const scoutInput = z.object({ needId: z.string().min(1).max(100) }).strict();
const scoutOutput = z.object({ needId: z.string(), candidates: z.array(z.object({ id: z.string(), name: z.string(), department: z.string(), year: z.number(), skills: z.array(z.string()), projects: z.number(), trust: z.number(), score: z.number(), reason: z.string(), missing: z.array(z.string()) })).max(10) });
const compareInput = z.object({ needId: z.string(), candidateIds: z.array(z.string()).min(2).max(3) }).strict();
const compareOutput = z.object({ candidates: z.array(z.object({ id: z.string(), name: z.string(), strengths: z.array(z.string()), gaps: z.array(z.string()), openQuestions: z.array(z.string()) })).max(3) });
const introInput = z.object({ needTitle: z.string().min(4).max(120), recipientName: z.string().min(1).max(80), reason: z.string().trim().min(10).max(300) }).strict();
const introOutput = z.object({ message: z.string().min(10).max(600) });
const digestInput = z.object({ needTitle: z.string().max(120), milestones: z.array(z.object({ week: z.number().int().min(1), title: z.string().max(100), status: z.string().max(30), feedback: z.string().max(300).optional() })).max(30) }).strict();
const digestOutput = z.object({ summary: z.string().max(600), risks: z.array(z.string().max(200)).max(8), nextSteps: z.array(z.string().max(200)).max(8) });
const coachInput = z.object({ skills: z.array(z.string().max(40)).max(30), targetNeedId: z.string().optional() }).strict();
const coachOutput = z.object({ gaps: z.array(z.object({ skill: z.string(), nextStep: z.string(), relatedNeed: z.string().nullable() })).max(8) });
const vettingInput = z.object({ startupName: z.string().max(100), websiteText: z.string().max(2500), listing: z.object({ title: z.string().max(120), compensationType: z.string().max(40), deliverables: z.array(z.string().max(200)).max(12) }) }).strict();
const vettingOutput = z.object({ flags: z.array(z.object({ category: z.string().max(60), severity: z.enum(["low", "medium", "high"]), evidence: z.string().max(240) })).max(10), summary: z.string().max(500) });
const insightInput = z.object({ question: z.string().trim().min(4).max(240) }).strict();
const insightOutput = z.object({ answer: z.string().max(500), view: z.enum(["department_skill_coverage", "verified_work_summary"]), numbers: z.array(z.object({ label: z.string(), value: z.number().nonnegative() })).max(10) });

type Definition = { input: z.ZodType; output: z.ZodType; fallback: (input: unknown) => unknown; adminOnly?: boolean };
function define<I extends z.ZodType, O extends z.ZodType>(input: I, output: O, fallback: (value: z.infer<I>) => unknown, adminOnly = false): Definition {
  return { input, output, fallback: value => fallback(input.parse(value)), adminOnly };
}
const definitions: Record<AgentName, Definition> = {
  "need-builder": define(needInput, needOutput, input => buildNeed(input.description, input.needType)),
  "search-translator": define(searchInput, searchOutput, translateSearch),
  "talent-scout": define(scoutInput, scoutOutput, scout),
  "match-explainer": define(explainerInput, explainerOutput, explain),
  "project-evidence": define(evidenceInput, evidenceOutput, evidenceFacts),
  compare: define(compareInput, compareOutput, compare),
  "intro-drafter": define(introInput, introOutput, input => ({ message: `Hi ${input.recipientName}, I’m reaching out about “${input.needTitle}.” ${input.reason} Would you be open to connecting?` })),
  "milestone-digest": define(digestInput, digestOutput, digestMilestones),
  "skill-gap-coach": define(coachInput, coachOutput, coach),
  vetting: define(vettingInput, vettingOutput, vetting, true),
  "placement-insights": define(insightInput, insightOutput, insights, true),
};

export function getAgentDefinition(agent: string) { return definitions[agent as AgentName]; }

function buildNeed(description: string, chosenType?: NeedType) {
  const normalized = description.toLowerCase();
  const type: NeedType = chosenType || (normalized.includes("intern") ? "internship" : normalized.includes("mentor") ? "mentor" : normalized.includes("teammate") || normalized.includes("hackathon") ? "teammate" : normalized.includes("one-week") || normalized.includes("task") ? "task" : "project");
  const skills = knownSkills.filter(skill => normalized.includes(skill.toLowerCase())).slice(0, 6);
  if (!skills.length) skills.push(...(type === "internship" ? ["React", "TypeScript"] : type === "mentor" ? ["Research"] : ["Frontend"]));
  const title = description.trim().replace(/[.!?][\s\S]*$/, "").replace(/^(need|looking for|seeking)\s+(a|an|two|one)?\s*/i, "").trim();
  const duration = /weekend/i.test(description) ? "1 week" : /one.week|1.week/i.test(description) ? "1 week" : type === "internship" ? "12 weeks" : type === "mentor" ? "4 weeks" : "3 weeks";
  return { title: title.length >= 4 ? title.slice(0, 120) : "Collaborate on a focused project", type, requiredSkills: skills.map(name => ({ name, minLevel: 2 })), niceToHave: [], scope: description.trim(), deliverables: ["Working demo or reviewable outcome", "Short handoff notes"], duration, weeklyCommitment: type === "mentor" || type === "teammate" ? 2 : 10, workMode: normalized.includes("on-site") || normalized.includes("onsite") ? "on_site" : normalized.includes("hybrid") ? "hybrid" : "remote", suggestedCompensationType: type === "mentor" || type === "teammate" ? "not_applicable" : "paid", milestones: [{ week: 1, title: "Align scope and success criteria" }, { week: Math.max(2, Number.parseInt(duration, 10) || 3), title: "Review and share a working outcome" }] };
}

function translateSearch(input: { query: string }) {
  const value = input.query.toLowerCase();
  const skills = knownSkills.filter(skill => value.includes(skill.toLowerCase())).slice(0, 10);
  const yearMatch = value.match(/\byear\s*([1-8])\b|\b([1-8])(st|nd|rd|th)[ -]year\b/);
  const hoursMatch = value.match(/\b(\d{1,2})\s*(?:hours?|hrs?)\b/);
  const type = needTypes.find(item => value.includes(item));
  return { skills, mode: value.includes("remote") ? "remote" : value.includes("hybrid") ? "hybrid" : value.includes("on-site") || value.includes("onsite") ? "on_site" : null, availability: hoursMatch ? Math.min(80, Number(hoursMatch[1])) : null, verifiedProjects: value.includes("verified") ? true : null, department: value.includes("computer science") ? "Computer Science" : value.includes("machine learning") ? "AI & Machine Learning" : null, year: yearMatch ? Number(yearMatch[1] || yearMatch[2]) : null, type: type || null };
}

function needById(id: string) { return sampleNeeds.find(need => need.id === id); }
function scout(input: { needId: string }) {
  const need = needById(input.needId) || sampleNeeds[0];
  return { needId: input.needId, candidates: samplePeople.filter(person => person.visibility === "visible").map(person => ({ person, match: scorePersonForNeed(person, need) })).sort((a, b) => b.match.score - a.match.score).slice(0, 10).map(({ person, match }) => ({ id: person.id, name: person.name, department: person.department, year: person.year, skills: person.verifiedSkills, projects: person.projects, trust: person.trust, score: match.score, reason: match.reason, missing: match.missing })) };
}
function explain(input: z.infer<typeof explainerInput>) { return { why: input.matched.length ? `Your ${input.matched.join(", ")} evidence aligns with the Need, with a ${input.evidenceFit}% evidence fit and ${input.availabilityFit}% availability fit.` : "Your availability and work mode align with the Need. Build evidence for the required skills to strengthen your fit.", missingSkills: input.missing, howToImprove: input.missing.slice(0, 3).map(skill => `Add a small ${skill} project with a clear demo or mentor feedback.`) }; }

function evidenceFacts(input: z.infer<typeof evidenceInput>) { return { techStack: [], activitySummary: "Public repository facts are shown without an AI summary.", readmeQuality: "unknown", demoStatus: input.demoUrl ? "not_checked" : "not_checked", flags: [], notes: "Repository evidence helps a mentor review work; it does not verify authorship or replace mentor approval.", facts: { commits: null, contributors: null, lastCommit: null } }; }
function compare(input: z.infer<typeof compareInput>) { return { candidates: input.candidateIds.map(id => { const person = samplePeople.find(item => item.id === id); const need = needById(input.needId) || sampleNeeds[0]; if (!person) return { id, name: "Candidate", strengths: [], gaps: [], openQuestions: ["Review the candidate’s public Skill Passport."] }; const fit = scorePersonForNeed(person, need); return { id, name: person.name, strengths: fit.matched, gaps: fit.missing, openQuestions: ["Ask about availability and preferred collaboration style."] }; }) }; }
function digestMilestones(input: z.infer<typeof digestInput>) { const late = input.milestones.filter(item => item.status === "overdue" || item.status === "stalled"); const done = input.milestones.filter(item => item.status === "completed" || item.status === "reviewed"); return { summary: `${done.length} of ${input.milestones.length} milestones are complete for ${input.needTitle || "this collaboration"}.`, risks: late.map(item => `Week ${item.week}: ${item.title} needs a check-in.`), nextSteps: input.milestones.filter(item => item.status !== "completed" && item.status !== "reviewed").slice(0, 3).map(item => `Review Week ${item.week}: ${item.title}.`) }; }
function coach(input: z.infer<typeof coachInput>) { const need = needById(input.targetNeedId || "") || sampleNeeds[0]; const gaps = need.requiredSkills.map(skill => skill.name).filter(skill => !input.skills.some(own => own.toLowerCase() === skill.toLowerCase())); return { gaps: gaps.slice(0, 5).map(skill => ({ skill, nextStep: `Build a small, reviewable ${skill} feature and request mentor feedback.`, relatedNeed: need.id })) }; }
function vetting(input: z.infer<typeof vettingInput>) { const flags: { category: string; severity: "low" | "medium" | "high"; evidence: string }[] = []; if (/fee|pay to apply|registration charge/i.test(input.websiteText)) flags.push({ category: "Student fee request", severity: "high", evidence: "Public website text appears to request a fee; confirm the exact page before deciding." }); if (!input.listing.compensationType) flags.push({ category: "Compensation missing", severity: "medium", evidence: "The listing does not state a compensation type." }); if (!input.listing.deliverables.length) flags.push({ category: "Deliverables unclear", severity: "medium", evidence: "No deliverables are listed." }); return { flags, summary: flags.length ? `Review ${flags.length} signal(s) for ${input.startupName}; this report does not make an approval decision.` : `No automated flags found for ${input.startupName}. Human review is still required.` }; }
function insights(input: z.infer<typeof insightInput>) { const departmentSkill = /react/i.test(input.question) ? "React" : /python/i.test(input.question) ? "Python" : "TypeScript"; const people = samplePeople; const matched = people.filter(person => person.skills.some(skill => skill.toLowerCase() === departmentSkill.toLowerCase())); return { answer: `${matched.length} of ${people.length} demo profiles list ${departmentSkill}; this is sample data, not a placement outcome.`, view: "department_skill_coverage", numbers: [{ label: "Profiles reviewed", value: people.length }, { label: `${departmentSkill} profiles`, value: matched.length }] }; }

export function findNeed(id: string): Need | undefined { return sampleNeeds.find(need => need.id === id); }
