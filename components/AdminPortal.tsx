"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowDownToLine, ArrowRight, BadgeCheck, Bell, BriefcaseBusiness, Building2, Check, CheckCircle2, FileText, GraduationCap, LayoutDashboard, Search, ShieldCheck, Users, X } from "lucide-react";
import { signOut } from "@/app/auth-actions";
import ThemeToggle from "@/components/ThemeToggle";

type Section = "Overview" | "Startup approvals" | "Student directory" | "Internships" | "Reports";
type Startup = { id: number; name: string; founder: string; focus: string; submitted: string; status: "Pending review" | "Approved" | "Declined" };

const navigation: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Startup approvals", icon: Building2 },
  { label: "Student directory", icon: GraduationCap },
  { label: "Internships", icon: BriefcaseBusiness },
  { label: "Reports", icon: FileText },
];

const initialStartups: Startup[] = [
  { id: 1, name: "ChainNova", founder: "Riya Sharma", focus: "Web3 · Seed stage", submitted: "Today, 9:42 AM", status: "Pending review" },
  { id: 2, name: "GreenLoop", founder: "Ananya Krishnan", focus: "Climate tech · Pre-seed", submitted: "Yesterday", status: "Pending review" },
  { id: 3, name: "MediLoop", founder: "Asha Nair", focus: "Healthtech · Series A", submitted: "Oct 8, 2026", status: "Approved" },
];

const students = [
  { name: "Arjun Menon", initials: "AM", department: "AI & Machine Learning", year: "Year 3", proof: "2 verified projects", readiness: 84 },
  { name: "Maya Kapoor", initials: "MK", department: "Computer Science", year: "Year 4", proof: "3 verified projects", readiness: 91 },
  { name: "Ishaan Rao", initials: "IR", department: "Product Design", year: "Year 2", proof: "2 verified projects", readiness: 78 },
  { name: "Sara Thomas", initials: "ST", department: "Electronics", year: "Year 3", proof: "2 verified projects", readiness: 86 },
];

export default function AdminPortal() {
  const [section, setSection] = useState<Section>("Overview");
  const [startups, setStartups] = useState(initialStartups);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [showAlerts, setShowAlerts] = useState(false);
  const openCount = startups.filter(startup => startup.status === "Pending review").length;
  const visibleStudents = useMemo(() => students.filter(student => `${student.name} ${student.department}`.toLowerCase().includes(search.toLowerCase())), [search]);

  function decideStartup(id: number, status: "Approved" | "Declined") {
    setStartups(current => current.map(startup => startup.id === id ? { ...startup, status } : startup));
    const startup = startups.find(item => item.id === id);
    setNotice(`${startup?.name || "Startup"} ${status.toLowerCase()}. This is a demo-only action.`);
    window.setTimeout(() => setNotice(""), 3200);
  }

  return <div className="admin-portal">
    <aside className="ap-sidebar">
      <Link className="ap-brand" href="/"><span><GraduationCap size={19}/></span>pramana<span className="ap-brand-dot">.</span></Link>
      <div className="ap-workspace">PLACEMENT WORKSPACE</div>
      <nav aria-label="Admin portal">
        {navigation.map(({ label, icon: Icon }) => <button className={`ap-nav ${section === label ? "active" : ""}`} key={label} onClick={() => setSection(label)}><Icon size={17}/><span>{label}</span>{label === "Startup approvals" && openCount > 0 && <b>{openCount}</b>}</button>)}
      </nav>
      <div className="ap-sidebar-bottom"><div className="ap-secure"><ShieldCheck size={16}/><span><strong>Verified campus</strong><small>Amrita · Coimbatore</small></span></div><div className="ap-user"><div className="ap-avatar">PM</div><div><strong>Placement Admin</strong><small>Administrator</small></div></div></div>
    </aside>

    <main className="ap-main">
      <header className="ap-topbar"><div className="ap-breadcrumb">Pramana <span>/</span> <strong>{section}</strong></div><div className="ap-top-actions"><span className="ap-demo-tag">DEMO PORTAL</span><ThemeToggle/><button className="ap-bell" aria-label="Show alerts" onClick={() => setShowAlerts(value => !value)}><Bell size={17}/><i/></button><form action={signOut}><button className="ap-signout">Sign out</button></form></div></header>
      {showAlerts && <div className="ap-alert-popover"><strong>Admin alerts</strong><p>{openCount} startup applications need review.</p><p>4 students are ready for placement check-in.</p></div>}
      <div className="ap-content">
        <div className="ap-heading"><div><span className="ap-eyebrow">MONDAY, OCTOBER 10, 2026 · PLACEMENT CELL</span><h1>{section === "Overview" ? "Placement command center" : section}</h1><p>Review verified talent, approve startups and keep outcomes moving.</p></div><div className="ap-heading-actions"><button className="ap-button secondary" onClick={() => setNotice("Export prepared with sample data only.")}><ArrowDownToLine size={15}/> Export report</button><button className="ap-button" onClick={() => setSection("Startup approvals")}><Check size={15}/> Review queue <span>{openCount}</span></button></div></div>
        <div className="ap-demo-note"><ShieldCheck size={15}/><span>Demo workspace · actions are local sample state and do not update Supabase.</span></div>

        {section === "Overview" && <>
          <div className="ap-stats">
            <article><span>VERIFIED STUDENTS</span><strong>1,248</strong><small><i>↑ 12%</i> this semester</small><div className="ap-stat-icon"><GraduationCap size={17}/></div></article>
            <article><span>APPROVED STARTUPS</span><strong>42</strong><small><i>↑ 8%</i> this semester</small><div className="ap-stat-icon"><Building2 size={17}/></div></article>
            <article><span>ACTIVE INTERNSHIPS</span><strong>86</strong><small>Across 42 startups</small><div className="ap-stat-icon"><BriefcaseBusiness size={17}/></div></article>
            <article><span>PLACEMENT READY</span><strong>72%</strong><small>With verified proof of work</small><div className="ap-stat-icon"><Activity size={17}/></div></article>
          </div>
          <div className="ap-overview-grid">
            <section className="ap-panel ap-queue"><div className="ap-panel-head"><div><h2>Startup review queue</h2><p>Verify the team before listings go live.</p></div><button className="ap-link" onClick={() => setSection("Startup approvals")}>View all <ArrowRight size={14}/></button></div>
              {startups.filter(startup => startup.status === "Pending review").map(startup => <article className="ap-startup-row" key={startup.id}><div className="ap-startup-mark">{startup.name.slice(0, 2).toUpperCase()}</div><div className="ap-row-copy"><strong>{startup.name}</strong><span>{startup.focus} · {startup.founder}</span></div><time>{startup.submitted}</time><button className="ap-review-button" onClick={() => setSection("Startup approvals")}>Review</button></article>)}
              {openCount === 0 && <p className="ap-empty">All startup applications are reviewed.</p>}
            </section>
            <section className="ap-panel"><div className="ap-panel-head"><div><h2>Student readiness</h2><p>Verified proof by department</p></div><button className="ap-icon-action" aria-label="Open student directory" onClick={() => setSection("Student directory")}><ArrowRight size={15}/></button></div>
              {[{ label: "AI & ML", value: 82 }, { label: "Computer Science", value: 74 }, { label: "IT", value: 69 }, { label: "ECE", value: 57 }, { label: "Design", value: 64 }].map(item => <div className="ap-bar-row" key={item.label}><span>{item.label}</span><div><i style={{ width: `${item.value}%` }}/></div><b>{item.value}%</b></div>)}
              <div className="ap-panel-foot"><BadgeCheck size={15}/> Readiness reflects mentor-verified work, not CGPA.</div>
            </section>
          </div>
          <section className="ap-panel ap-activity"><div className="ap-panel-head"><div><h2>Recent placement activity</h2><p>Latest student and startup milestones</p></div><span className="ap-live"><i/> LIVE DEMO</span></div>
            {[{ icon: CheckCircle2, title: "Arjun Menon completed a ChainNova milestone", time: "18 min ago", meta: "Web3 Frontend Intern · Week 2" }, { icon: Users, title: "4 students became placement ready", time: "2 hours ago", meta: "AI & Machine Learning · verified projects" }, { icon: Building2, title: "GreenLoop submitted startup verification", time: "Yesterday", meta: "Climate tech · Pre-seed" }].map(({ icon: Icon, title, time, meta }) => <article className="ap-activity-row" key={title}><span><Icon size={16}/></span><div><strong>{title}</strong><small>{meta}</small></div><time>{time}</time></article>)}
          </section>
        </>}

        {section === "Startup approvals" && <section className="ap-panel ap-table-panel"><div className="ap-panel-head"><div><h2>Startup verification</h2><p>Approvals shown here are a local demo; real status changes require the admin API.</p></div><span className="ap-count-pill">{openCount} pending</span></div>
          {startups.map(startup => <article className="ap-approval-row" key={startup.id}><div className="ap-startup-mark">{startup.name.slice(0, 2).toUpperCase()}</div><div className="ap-row-copy"><strong>{startup.name}</strong><span>{startup.founder} · {startup.focus}</span><small>Submitted {startup.submitted}</small></div><span className={`ap-status ${startup.status === "Approved" ? "approved" : startup.status === "Declined" ? "declined" : "pending"}`}>{startup.status}</span>{startup.status === "Pending review" && <div className="ap-row-actions"><button className="ap-button secondary" onClick={() => decideStartup(startup.id, "Declined")}><X size={14}/> Decline</button><button className="ap-button" onClick={() => decideStartup(startup.id, "Approved")}><Check size={14}/> Approve</button></div>}</article>)}
        </section>}

        {section === "Student directory" && <section className="ap-panel ap-table-panel"><div className="ap-panel-head"><div><h2>Verified student directory</h2><p>Sample profiles and proof-of-work readiness.</p></div><label className="ap-search"><Search size={15}/><input aria-label="Search students" placeholder="Search students" value={search} onChange={event => setSearch(event.target.value)}/></label></div><div className="ap-table ap-student-table"><div className="ap-table-header"><span>STUDENT</span><span>DEPARTMENT</span><span>PROOF OF WORK</span><span>READINESS</span></div>{visibleStudents.map(student => <article className="ap-table-row" key={student.name}><div className="ap-student-name"><span>{student.initials}</span><strong>{student.name}</strong></div><span>{student.department} · {student.year}</span><span>{student.proof}</span><strong className="ap-readiness">{student.readiness}%</strong></article>)}</div></section>}

        {section === "Internships" && <section className="ap-panel ap-table-panel"><div className="ap-panel-head"><div><h2>Internship oversight</h2><p>Approved and pending opportunities across verified startups.</p></div><span className="ap-count-pill">86 active</span></div>{[{ title: "Web3 Frontend Engineer Intern", company: "ChainNova", status: "Approved", applicants: 18 }, { title: "Machine Learning Intern", company: "Nimble AI", status: "Pending review", applicants: 0 }, { title: "Product Engineering Intern", company: "MediLoop", status: "Approved", applicants: 12 }].map(item => <article className="ap-approval-row" key={item.title}><div className="ap-row-copy"><strong>{item.title}</strong><span>{item.company} · {item.applicants} applicants</span></div><span className={`ap-status ${item.status === "Approved" ? "approved" : "pending"}`}>{item.status}</span></article>)}</section>}

        {section === "Reports" && <section className="ap-panel ap-reports"><div className="ap-panel-head"><div><h2>Trust & safety reports</h2><p>Sample queue for placement-cell review.</p></div><span className="ap-count-pill">2 open</span></div>{[{ title: "Stipend terms need clarification", startup: "Northstar Mobility", date: "Today" }, { title: "Internship scope differs from posting", startup: "BrightPath", date: "Oct 8" }].map(report => <article className="ap-approval-row" key={report.title}><div className="ap-row-copy"><strong>{report.title}</strong><span>{report.startup} · {report.date}</span></div><button className="ap-button secondary" onClick={() => setNotice("Report opened in the sample queue.")}>Review <ArrowRight size={14}/></button></article>)}</section>}
      </div>
    </main>
    <Link className="ap-button ap-outreach-shortcut" href="/admin/outreach"><Building2 size={14}/> Startup outreach</Link>
    {notice && <div className="ap-toast" role="status">{notice}</div>}
  </div>;
}
