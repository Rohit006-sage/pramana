import { z } from "zod";

export const needTypes = ["internship", "project", "teammate", "mentor", "task"] as const;
export const needTypeSchema = z.enum(needTypes);
export const needInputSchema = z.object({
  title: z.string().trim().min(4).max(120),
  type: needTypeSchema,
  description: z.string().trim().min(20).max(4000),
  requiredSkills: z.array(z.object({ name: z.string().trim().min(1).max(40), minLevel: z.number().int().min(1).max(5) })).max(12),
  niceToHave: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  scope: z.string().trim().max(1200).default(""),
  deliverables: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  duration: z.string().trim().min(1).max(60),
  weeklyCommitment: z.number().int().min(0).max(80),
  workMode: z.enum(["remote", "hybrid", "on_site", "flexible"]),
  location: z.string().trim().max(100).default(""),
  openings: z.number().int().min(1).max(100).default(1),
  deadline: z.string().optional(),
  compensationType: z.enum(["paid", "unpaid", "performance_based", "not_applicable"]),
  compensationAmount: z.number().nonnegative().optional(),
  visibility: z.enum(["campus", "verified_public"]).default("campus"),
  conversionPossible: z.boolean().default(false),
}).strict().refine(value => (value.type === "mentor" || value.type === "teammate") ? value.compensationType === "not_applicable" : value.compensationType !== "not_applicable", { message: "Choose a compensation type appropriate to this Need." });

export type NeedType = typeof needTypes[number];
export type Need = {
  id: string; title: string; type: NeedType; description: string; poster: string; posterType: "student" | "startup" | "mentor" | "faculty" | "alumni";
  verified: string[]; requiredSkills: { name: string; minLevel: number }[]; niceToHave: string[]; scope: string; deliverables: string[];
  duration: string; weeklyCommitment: number; workMode: "remote" | "hybrid" | "on_site" | "flexible"; location?: string; openings: number;
  deadline: string; compensationType: "paid" | "unpaid" | "performance_based" | "not_applicable"; compensationAmount?: number;
  visibility: "campus" | "verified_public"; status: "draft" | "pending_approval" | "open" | "filled" | "closed" | "expired";
  conversionPossible?: boolean; matchScore?: number; matchReason?: string; createdAt: string;
};

const now = "2026-10-10";
export const sampleNeeds: Need[] = [
  { id:"need-react-intern",title:"React developer for a Web3 dashboard",type:"internship",description:"Join ChainNova to build a polished, accessible dashboard for on-chain finance. Work with the founding team and ship weekly improvements.",poster:"ChainNova",posterType:"startup",verified:["Admin approved organization"],requiredSkills:[{name:"React",minLevel:3},{name:"TypeScript",minLevel:2}],niceToHave:["Solidity","Accessibility"],scope:"Build dashboard features from design through review.",deliverables:["Responsive portfolio dashboard","Wallet activity view","Weekly demos"],duration:"12 weeks",weeklyCommitment:12,workMode:"remote",openings:2,deadline:"2026-11-15",compensationType:"paid",compensationAmount:18000,visibility:"campus",status:"open",conversionPossible:true,matchScore:91,matchReason:"Your verified React project and remote availability fit the core work.",createdAt:now},
  { id:"need-hackathon-team",title:"Two teammates for a climate hackathon",type:"teammate",description:"Looking for two collaborators to prototype a campus climate data tool for a weekend hackathon.",poster:"Arjun Menon",posterType:"student",verified:["College verified"],requiredSkills:[{name:"Machine Learning",minLevel:2},{name:"Frontend",minLevel:2}],niceToHave:["Data visualization"],scope:"Co-design, build and present a weekend prototype.",deliverables:["Working demo","Short project presentation"],duration:"1 week",weeklyCommitment:8,workMode:"flexible",openings:2,deadline:"2026-10-24",compensationType:"not_applicable",visibility:"campus",status:"open",matchScore:86,matchReason:"Your ML work and frontend evidence complement this team.",createdAt:now},
  { id:"need-ml-mentor",title:"Mentor for a multilingual campus assistant",type:"mentor",description:"Seeking a mentor who can review a student-built multilingual question-answering assistant and help plan safe evaluations.",poster:"Meera Nair",posterType:"student",verified:["College verified"],requiredSkills:[{name:"Natural Language Processing",minLevel:3}],niceToHave:["Evaluation"],scope:"A short weekly review and feedback on the evaluation plan.",deliverables:["Two review sessions","Written feedback"],duration:"4 weeks",weeklyCommitment:2,workMode:"remote",openings:1,deadline:"2026-11-02",compensationType:"not_applicable",visibility:"campus",status:"open",createdAt:now},
  { id:"need-design-task",title:"Design a one-week onboarding flow",type:"task",description:"Create and test a clear onboarding flow for a small student productivity product.",poster:"Nimble AI",posterType:"startup",verified:["Admin approved organization"],requiredSkills:[{name:"Figma",minLevel:2},{name:"UX Research",minLevel:2}],niceToHave:["Prototyping"],scope:"Work with one product lead and test with five student users.",deliverables:["Figma prototype","Short usability findings"],duration:"1 week",weeklyCommitment:8,workMode:"remote",openings:1,deadline:"2026-10-28",compensationType:"paid",compensationAmount:6000,visibility:"campus",status:"open",createdAt:now},
  { id:"need-api-project",title:"Build a campus events API",type:"project",description:"Build and document a small API to help student clubs publish campus events.",poster:"Northstar Labs",posterType:"startup",verified:["Admin approved organization"],requiredSkills:[{name:"Node.js",minLevel:2},{name:"PostgreSQL",minLevel:2}],niceToHave:["OpenAPI"],scope:"Design a minimal API with validation and deploy a demo.",deliverables:["Documented API","Test suite","Deployment link"],duration:"3 weeks",weeklyCommitment:10,workMode:"hybrid",location:"Bengaluru",openings:1,deadline:"2026-11-10",compensationType:"performance_based",visibility:"verified_public",status:"open",createdAt:now},
  { id:"need-frontend-pair",title:"Pair with a frontend builder",type:"teammate",description:"I have a backend prototype for a student resource finder and need a teammate to shape the interface.",poster:"Karthik Rao",posterType:"student",verified:["College verified"],requiredSkills:[{name:"React",minLevel:2}],niceToHave:["Design systems"],scope:"Collaborate asynchronously on an MVP over four weekends.",deliverables:["Accessible interface","Project demo"],duration:"4 weeks",weeklyCommitment:6,workMode:"remote",openings:1,deadline:"2026-11-01",compensationType:"not_applicable",visibility:"campus",status:"open",createdAt:now},
  { id:"need-data-intern",title:"Data intern for growth experiments",type:"internship",description:"Help GoodCart explore customer journeys and turn findings into measurable growth experiments.",poster:"GoodCart",posterType:"startup",verified:["Admin approved organization"],requiredSkills:[{name:"SQL",minLevel:2},{name:"Analytics",minLevel:2}],niceToHave:["Python"],scope:"Analyze product data and share a weekly experiment readout.",deliverables:["Funnel analysis","Two experiment proposals"],duration:"10 weeks",weeklyCommitment:10,workMode:"hybrid",location:"Mumbai",openings:1,deadline:"2026-11-21",compensationType:"paid",compensationAmount:15000,visibility:"campus",status:"open",conversionPossible:false,createdAt:now},
  { id:"need-mentor-design",title:"Review an accessibility-first prototype",type:"mentor",description:"A student team would value feedback on an accessible campus navigation prototype.",poster:"Ishaan Rao",posterType:"student",verified:["College verified"],requiredSkills:[{name:"Accessibility",minLevel:3},{name:"UX Research",minLevel:2}],niceToHave:["Figma"],scope:"Review one prototype and suggest a practical next iteration.",deliverables:["One feedback session","Actionable review notes"],duration:"2 weeks",weeklyCommitment:1,workMode:"remote",openings:1,deadline:"2026-11-04",compensationType:"not_applicable",visibility:"campus",status:"open",createdAt:now},
  { id:"need-ml-project",title:"Prototype a crop-health classifier",type:"project",description:"Explore a small public satellite dataset and prototype a crop-health classifier for a student showcase.",poster:"Green Futures Lab",posterType:"faculty",verified:["Faculty verified"],requiredSkills:[{name:"Python",minLevel:2},{name:"Computer Vision",minLevel:2}],niceToHave:["Geospatial data"],scope:"Keep the scope educational and document data limitations.",deliverables:["Reproducible notebook","Short demo"],duration:"3 weeks",weeklyCommitment:8,workMode:"remote",openings:2,deadline:"2026-11-08",compensationType:"unpaid",visibility:"campus",status:"open",createdAt:now},
  { id:"need-api-intern",title:"Full-stack intern for finance tools",type:"internship",description:"Build and test student-facing finance features with the Finwise product engineering team.",poster:"Finwise",posterType:"startup",verified:["Admin approved organization"],requiredSkills:[{name:"React",minLevel:2},{name:"TypeScript",minLevel:2}],niceToHave:["Node.js"],scope:"Ship a small feature end-to-end with tests and product feedback.",deliverables:["Budgeting feature","Tests and documentation"],duration:"12 weeks",weeklyCommitment:15,workMode:"remote",openings:2,deadline:"2026-11-30",compensationType:"paid",compensationAmount:25000,visibility:"campus",status:"open",conversionPossible:true,createdAt:now},
  { id:"need-community-task",title:"Map student founder resources",type:"task",description:"Help map public campus and community resources available to first-time student founders.",poster:"Amrita Innovation Cell",posterType:"faculty",verified:["Faculty verified"],requiredSkills:[{name:"Research",minLevel:2}],niceToHave:["Writing"],scope:"Gather public resources and verify the details with the placement cell.",deliverables:["Resource map","One-page summary"],duration:"10 days",weeklyCommitment:6,workMode:"flexible",openings:2,deadline:"2026-10-31",compensationType:"unpaid",visibility:"campus",status:"open",createdAt:now},
  { id:"need-pending-design",title:"Design systems contributor",type:"project",description:"Help Nimbus Labs document a small UI kit and improve component accessibility.",poster:"Nimbus Labs",posterType:"startup",verified:[],requiredSkills:[{name:"React",minLevel:2},{name:"Accessibility",minLevel:2}],niceToHave:["Storybook"],scope:"Audit and document accessible components.",deliverables:["Component audit","Usage guide"],duration:"2 weeks",weeklyCommitment:8,workMode:"remote",openings:1,deadline:"2026-11-05",compensationType:"paid",visibility:"campus",status:"pending_approval",createdAt:now},
];

export type Person = { id: string; name: string; department: string; year: number; skills: string[]; skillLevels?: Record<string,number>; verifiedSkills: string[]; projects: number; trust: number; availability: number; workModes: string[]; visibility: "visible" | "connected" | "hidden" };
export const samplePeople: Person[] = [
  {id:"arjun",name:"Arjun Menon",department:"AI & Machine Learning",year:3,skills:["React","Python","Machine Learning","TypeScript"],skillLevels:{react:3,python:3,"machine learning":3,typescript:2},verifiedSkills:["React","Python"],projects:3,trust:91,availability:12,workModes:["remote","hybrid"],visibility:"visible"},
  {id:"meera",name:"Meera Nair",department:"Computer Science",year:4,skills:["React","TypeScript","Node.js","UX Research"],skillLevels:{react:4,typescript:3,"node.js":3,"ux research":3},verifiedSkills:["React","TypeScript","Node.js"],projects:4,trust:84,availability:15,workModes:["remote"],visibility:"visible"},
  {id:"karthik",name:"Karthik Rao",department:"Information Technology",year:3,skills:["JavaScript","Solidity","UI Design","React"],skillLevels:{javascript:3,solidity:3,"ui design":2,react:2},verifiedSkills:["Solidity"],projects:2,trust:76,availability:10,workModes:["remote"],visibility:"visible"},
  {id:"sara",name:"Sara Thomas",department:"Electronics",year:4,skills:["Python","IoT","Computer Vision"],skillLevels:{python:3,iot:3,"computer vision":3},verifiedSkills:["Python","Computer Vision"],projects:2,trust:86,availability:15,workModes:["remote"],visibility:"visible"},
];

export function scorePersonForNeed(person: Person, need: Need) {
  const required = need.requiredSkills;
  const matched = required.filter(skill => person.skills.some(value => value.toLowerCase() === skill.name.toLowerCase()) && (person.skillLevels?.[skill.name.toLowerCase()] ?? 2) >= skill.minLevel);
  const evidenceMatches = matched.filter(skill => person.verifiedSkills.some(value => value.toLowerCase() === skill.name.toLowerCase()));
  const missing = required.filter(skill => !matched.includes(skill)).map(skill => skill.name);
  const skill = required.length ? Math.round(matched.length / required.length * 50) : 30;
  const evidence = required.length ? Math.round(evidenceMatches.length / required.length * 20) : 0;
  const availability = person.availability >= need.weeklyCommitment ? 15 : Math.round(person.availability / Math.max(need.weeklyCommitment, 1) * 15);
  const mode = need.workMode === "flexible" || person.workModes.includes(need.workMode) ? 10 : 3;
  const trust = Math.round(person.trust / 100 * 5);
  const score = Math.min(99, skill + evidence + availability + mode + trust);
  return { score, subscores: { skill, evidence, availability, mode, trust }, missing, matched: matched.map(item => item.name), reason: matched.length ? `Verified ${evidenceMatches.map(item => item.name).join(", ") || matched.map(item => item.name).join(", ")} evidence and ${person.availability} hours of availability align with this Need.` : "Availability and work mode fit; add evidence for the required skills to strengthen the match." };
}
