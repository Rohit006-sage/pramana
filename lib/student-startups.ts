import { internships, scoreMatch } from "@/lib/demo";

export type StartupConnectionStatus = "Invited" | "Applied" | "Shortlisted" | "Interview" | "Selected" | "In Progress" | "Completed" | "Rejected" | "Saved";
export type StartupRecord = {
  id: string;
  name: string;
  mark: string;
  industry: string;
  stage: string;
  teamSize: string;
  description: string;
  website: string;
  verified: boolean;
  collegeStartup: boolean;
  founder: string;
  mentor: string;
  rating?: string;
  outcomes: string;
  status: StartupConnectionStatus | null;
  saved?: boolean;
  activity: string;
  connected: boolean;
  hiring: boolean;
  domain: string;
  mode: string;
  internship?: { title: string; duration: string; mode: string; stipendType: string; skills: string[]; certificate?: string; week?: number };
  history: { title: string; when: string; detail: string }[];
  invitationPending?: boolean;
  invitationId?: string;
  matchScore?: number | null;
  matchReason?: string;
  missingSkills?: string[];
};

export const seededStartups: StartupRecord[] = [
  { id: "chainnova", name: "ChainNova", mark: "CN", industry: "Web3", stage: "Seed", teamSize: "12 people", description: "Building accessible on-chain finance tools with a small product-minded team.", website: "https://chainnova.example", verified: true, collegeStartup: false, founder: "Riya Sharma", mentor: "Dev Khanna", status: "In Progress", activity: "Today", connected: true, hiring: true, domain: "Frontend", mode: "Remote", outcomes: "2 interns completed, 1 converted to full-time", internship: { title: "Web3 Frontend Intern", duration: "12 weeks", mode: "Remote", stipendType: "Paid", skills: ["React", "TypeScript", "Solidity"], week: 2 }, history: [{ title: "Selected", when: "May 12", detail: "Offer accepted for Web3 Frontend Intern." }, { title: "Started internship", when: "May 19", detail: "Week 2 milestone: ship the portfolio analytics view." }] },
  { id: "mediloop", name: "MediLoop", mark: "ML", industry: "Healthtech", stage: "Series A", teamSize: "48 people", description: "Making patient and clinician experiences simpler through thoughtful digital health products.", website: "https://mediloop.example", verified: true, collegeStartup: false, founder: "Asha Nair", mentor: "Karan Rao", status: "Interview", activity: "Yesterday", connected: true, hiring: true, domain: "Product engineering", mode: "Remote", rating: "4.8 / 5", outcomes: "3 interns completed, 1 converted to full-time", internship: { title: "Product Engineering Intern", duration: "16 weeks", mode: "Remote", stipendType: "Paid", skills: ["React", "Node.js", "PostgreSQL"] }, history: [{ title: "Application shortlisted", when: "May 14", detail: "The team would like to meet you." }, { title: "Interview scheduled", when: "May 21", detail: "Product engineering conversation · 2:30 PM." }] },
  { id: "paynest", name: "PayNest", mark: "PN", industry: "Fintech", stage: "Pre-seed", teamSize: "9 people", description: "Helping first-time earners build better money habits with friendly, useful tools.", website: "https://paynest.example", verified: true, collegeStartup: false, founder: "Nikhil Verma", mentor: "Sonia Iyer", status: "Applied", activity: "May 17", connected: true, hiring: true, domain: "Full-stack", mode: "Hybrid", outcomes: "1 intern completed", internship: { title: "Full-stack Developer Intern", duration: "12 weeks", mode: "Hybrid", stipendType: "Paid", skills: ["React", "TypeScript", "Node.js"] }, history: [{ title: "Application submitted", when: "May 17", detail: "Your Skill Passport was shared with the hiring team." }] },
  { id: "greenloop", name: "GreenLoop", mark: "GL", industry: "Climate tech", stage: "Idea / pre-seed", teamSize: "5 people", description: "An Amrita-founded venture building practical circular-economy tools for local communities.", website: "https://greenloop.example", verified: true, collegeStartup: true, founder: "Ananya Krishnan", mentor: "Prof. Meera Das", status: "Invited", activity: "May 16", connected: true, hiring: true, domain: "Product", mode: "Hybrid", outcomes: "First intern cohort", invitationPending: true, internship: { title: "Product Research Intern", duration: "10 weeks", mode: "Hybrid", stipendType: "Unpaid", skills: ["Research", "Product strategy", "Communication"] }, history: [{ title: "Founder invitation", when: "May 16", detail: "Ananya invited you to apply for Product Research Intern." }] },
  { id: "cartcraft", name: "CartCraft", mark: "CC", industry: "D2C", stage: "Seed", teamSize: "18 people", description: "Giving independent makers a clearer path from first order to loyal customer.", website: "https://cartcraft.example", verified: true, collegeStartup: false, founder: "Rohan Malhotra", mentor: "Ira Bose", status: "Saved", saved: true, activity: "May 15", connected: true, hiring: false, domain: "Growth & data", mode: "Remote", outcomes: "2 interns completed", history: [{ title: "Startup saved", when: "May 15", detail: "You followed CartCraft." }] },
  { id: "codeharbor", name: "CodeHarbor", mark: "CH", industry: "Developer tools", stage: "Seed", teamSize: "14 people", description: "Developer-first collaboration tools for teams shipping open-source software.", website: "https://codeharbor.example", verified: true, collegeStartup: false, founder: "Maya Joseph", mentor: "Arun Pillai", status: "Rejected", activity: "May 9", connected: true, hiring: true, domain: "Frontend", mode: "Remote", outcomes: "1 intern completed", internship: { title: "Frontend Engineering Intern", duration: "12 weeks", mode: "Remote", stipendType: "Paid", skills: ["React", "TypeScript", "Accessibility"] }, history: [{ title: "Application reviewed", when: "May 9", detail: "The team moved forward with another candidate. Your work remains valuable." }] },
  { id: "brightpath", name: "BrightPath", mark: "BP", industry: "Edtech", stage: "Series A", teamSize: "35 people", description: "Helping learners build confident, career-ready skills through guided projects.", website: "https://brightpath.example", verified: true, collegeStartup: false, founder: "Meera Thomas", mentor: "Vikram Shah", rating: "4.9 / 5", status: "Completed", activity: "Apr 28", connected: true, hiring: false, domain: "AI & learning", mode: "Remote", outcomes: "8 interns completed, 2 converted to full-time", internship: { title: "Learning Tools Intern", duration: "12 weeks", mode: "Remote", stipendType: "Paid", skills: ["Python", "React", "Machine Learning"], certificate: "PR-2026-BP-6D19A84F3C72" }, history: [{ title: "Internship completed", when: "Apr 28", detail: "All milestones reviewed and certificate issued." }] },
  { id: "nimbus-labs", name: "Nimbus Labs", mark: "NL", industry: "AI SaaS", stage: "Pre-seed", teamSize: "7 people", description: "An early-stage AI workspace company awaiting placement-cell review.", website: "https://nimbus.example", verified: false, collegeStartup: false, founder: "", mentor: "", status: "Saved", activity: "May 18", connected: false, hiring: true, domain: "AI & data", mode: "Remote", outcomes: "No completed internships", history: [] },
  { id: "northstar", name: "Northstar Mobility", mark: "NM", industry: "Climate tech", stage: "Seed", teamSize: "16 people", description: "Designing accessible electric mobility for the next generation of Indian cities.", website: "https://northstar-mobility.example", verified: true, collegeStartup: true, founder: "Kavya Raman", mentor: "S. Narayanan", rating: "4.7 / 5", status: "Saved", activity: "May 18", connected: false, hiring: true, domain: "Frontend", mode: "Hybrid", outcomes: "4 interns completed, 1 converted to full-time", internship: { title: "Frontend Product Intern", duration: "12 weeks", mode: "Hybrid", stipendType: "Paid", skills: ["React", "TypeScript", "Maps"] }, history: [] },
];

export const connectionTabs = ["Connected", "Applied", "Invited", "Working with", "Saved", "Discover"] as const;
export type ConnectionTab = typeof connectionTabs[number];

export function getStartupMatch(startup: StartupRecord) {
  if (startup.matchScore !== undefined && startup.matchScore !== null) return { total: startup.matchScore, shared: [], missing: startup.missingSkills || [], reason: startup.matchReason || "Your skills and project evidence align with this role.", improvement: startup.missingSkills?.length ? `Build a small ${startup.missingSkills[0]} project to strengthen this match.` : "Add a recent project demo to give recruiters more evidence." };
  const job = internships.find(item => item.company.toLowerCase() === startup.name.toLowerCase());
  if (job) return scoreMatch(job);
  const shared = startup.internship?.skills.filter(skill => ["Python", "React", "Machine Learning", "TypeScript"].includes(skill)) || [];
  const missing = startup.internship?.skills.filter(skill => !shared.includes(skill)) || [];
  const total = Math.min(97, 58 + shared.length * 11 + (startup.mode === "Remote" ? 8 : 4));
  return { total, shared, missing, reason: shared.length ? `Your verified projects demonstrate ${shared.slice(0, 2).join(" and ")}, which fits this team’s open role.` : `Your projects and availability align with this startup’s current focus.`, improvement: missing.length ? `A small project demonstrating ${missing[0]} would strengthen this match.` : "Add a recent project demo to show your latest work." };
}

export function matchesTab(startup: StartupRecord, tab: ConnectionTab) {
  if (tab === "Discover") return !startup.connected && startup.verified;
  if (tab === "Connected") return startup.connected;
  if (tab === "Applied") return ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"].includes(startup.status || "");
  if (tab === "Invited") return startup.status === "Invited";
  if (tab === "Working with") return startup.status === "In Progress" || startup.status === "Completed";
  return Boolean(startup.saved);
}
