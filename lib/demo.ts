export type Internship = { id: number; company: string; mark: string; color: string; industry: string; title: string; skills: string[]; duration: string; mode: string; stipend: string; hours: number; openings: number; verified: boolean; interests: string[]; description: string; deadline: string };

export const internships: Internship[] = [
  { id: 1, company: "ChainNova", mark: "CN", color: "lime", industry: "Web3 · Seed", title: "Web3 Frontend Engineer Intern", skills: ["React", "TypeScript", "Solidity"], duration: "3 months", mode: "Remote", stipend: "₹18,000 / month", hours: 12, openings: 2, verified: true, interests: ["web3", "frontend", "ai"], description: "Build the next generation of on-chain dashboards. Work directly with the founding team on a production DeFi analytics product.", deadline: "May 28" },
  { id: 2, company: "Nimble AI", mark: "NA", color: "violet", industry: "AI SaaS · Pre-seed", title: "Machine Learning Intern", skills: ["Python", "Machine Learning", "FastAPI"], duration: "3 months", mode: "Hybrid · Bengaluru", stipend: "₹22,000 / month", hours: 15, openings: 1, verified: true, interests: ["ai", "machine learning", "data"], description: "Prototype small language model features and bring them into a fast-growing AI workspace.", deadline: "June 2" },
  { id: 3, company: "MediLoop", mark: "ML", color: "blue", industry: "Healthtech · Series A", title: "Product Engineering Intern", skills: ["React", "Node.js", "PostgreSQL"], duration: "4 months", mode: "Remote", stipend: "₹20,000 / month", hours: 12, openings: 2, verified: true, interests: ["healthtech", "product", "frontend"], description: "Ship thoughtful patient and clinician experiences alongside a product-led engineering team.", deadline: "June 10" },
  { id: 4, company: "GoodCart", mark: "GC", color: "orange", industry: "D2C · Seed", title: "Data & Growth Intern", skills: ["Python", "SQL", "Analytics"], duration: "3 months", mode: "Hybrid · Mumbai", stipend: "₹15,000 / month", hours: 10, openings: 1, verified: true, interests: ["data", "d2c", "analytics"], description: "Turn customer and commerce data into experiments that help a new consumer brand grow.", deadline: "June 15" },
  { id: 5, company: "Finwise", mark: "FW", color: "lime", industry: "Fintech · Series A", title: "Full-stack Developer Intern", skills: ["React", "TypeScript", "Node.js"], duration: "3 months", mode: "Remote", stipend: "₹25,000 / month", hours: 15, openings: 2, verified: true, interests: ["fintech", "frontend", "web3"], description: "Build reliable tools that make personal finance simpler for first-time investors.", deadline: "June 20" },
  { id: 6, company: "Learnloop", mark: "LL", color: "violet", industry: "Edtech · Pre-seed", title: "AI Product Intern", skills: ["Python", "React", "LLMs"], duration: "2 months", mode: "Remote", stipend: "₹12,000 / month", hours: 10, openings: 1, verified: true, interests: ["ai", "edtech", "product"], description: "Prototype practical AI learning tools with a small, ambitious product team.", deadline: "June 25" },
];

export const activity = [
  { title: "ChainNova viewed your passport", when: "2 hours ago", icon: "eye" },
  { title: "Mentor verified your ML project", when: "Yesterday", icon: "check" },
  { title: "New opportunity matches your skills", when: "Yesterday", icon: "spark" },
];

export const students = [
  { name:"Arjun Menon", department:"AI & Machine Learning", year:3, score:84, skills:["Python","React","Machine Learning"], project:"Campus Companion — 200+ student users", availability:"12 hrs/week · Remote", verifiedProjects:2 },
  { name:"Meera Nair", department:"Computer Science", year:4, score:91, skills:["React","TypeScript","Node.js"], project:"Open source design system — 40+ contributors", availability:"20 hrs/week · Hybrid", verifiedProjects:3 },
  { name:"Karthik Rao", department:"Information Technology", year:3, score:76, skills:["JavaScript","Solidity","UI Design"], project:"Wallet explorer for student builders", availability:"12 hrs/week · Remote", verifiedProjects:2 },
  { name:"Sara Thomas", department:"Electronics", year:4, score:86, skills:["Python","IoT","Computer Vision"], project:"Low-cost campus air quality sensors", availability:"15 hrs/week · Remote", verifiedProjects:2 },
  { name:"Maya Kapoor", department:"Computer Science", year:3, score:88, skills:["Figma","React","UX Research"], project:"Accessible campus navigation prototype", availability:"10 hrs/week · Remote", verifiedProjects:2 },
  { name:"Dev Patel", department:"AI & Machine Learning", year:2, score:79, skills:["Python","SQL","Machine Learning"], project:"Crop health classifier using open satellite data", availability:"8 hrs/week · Remote", verifiedProjects:1 },
  { name:"Ananya Das", department:"Business", year:4, score:82, skills:["Analytics","SQL","Product Strategy"], project:"Student-led marketplace growth experiments", availability:"15 hrs/week · Hybrid", verifiedProjects:2 },
  { name:"Rohan Iyer", department:"Information Technology", year:3, score:80, skills:["Node.js","PostgreSQL","TypeScript"], project:"Campus event API with 1,000 test users", availability:"12 hrs/week · Remote", verifiedProjects:2 },
  { name:"Ishaan Rao", department:"Design", year:3, score:78, skills:["Figma","Prototyping","UX Research"], project:"Accessible campus navigation app", availability:"10 hrs/week · Remote", verifiedProjects:2 },
  { name:"Priya Menon", department:"Electronics", year:2, score:75, skills:["Arduino","Python","IoT"], project:"Low-cost smart irrigation monitor", availability:"8 hrs/week · On-site", verifiedProjects:1 },
  { name:"Kabir Shah", department:"Business", year:3, score:77, skills:["Market Research","Excel","Storytelling"], project:"Customer discovery for a student startup", availability:"12 hrs/week · Hybrid", verifiedProjects:1 },
  { name:"Nisha Verma", department:"AI & Machine Learning", year:4, score:89, skills:["Python","NLP","FastAPI"], project:"Multilingual campus FAQ assistant", availability:"18 hrs/week · Remote", verifiedProjects:3 },
];

export function scoreMatch(job: Internship, studentSkills = ["Python", "Machine Learning", "React", "TypeScript"]) {
  const skills = studentSkills;
  const shared = job.skills.filter(skill => skills.some(own => own.toLowerCase() === skill.toLowerCase() || (own === "ML" && skill === "Machine Learning")));
  const missing = job.skills.filter(skill => !shared.includes(skill));
  const subscores = {
    skillOverlap: Math.round(shared.length / Math.max(job.skills.length, 1) * 40),
    interestAlignment: job.interests.some(item => ["ai", "frontend", "web3", "product"].includes(item)) ? 15 : 7,
    availabilityFit: job.hours <= 12 ? 15 : job.hours <= 15 ? 10 : 4,
    workModeFit: job.mode.startsWith("Remote") ? 10 : 6,
    durationFit: ["2 months", "3 months"].includes(job.duration) ? 6 : 3,
    portfolioEvidence: job.verified && shared.length > 0 ? 15 : 0,
  };
  const total = Math.min(99, Object.values(subscores).reduce((sum, score) => sum + score, 0));
  return { total, shared, missing, subscores, reason: shared.length ? `Your verified projects show ${shared.join(" and ")}, with ${job.mode.toLowerCase()} availability that fits this role.` : "This role aligns with your interests and weekly availability.", improvement: missing.length ? `Build a small ${missing[0]} feature and link it to a project to strengthen this match.` : "Add a recent project demo to give recruiters more evidence." };
}
