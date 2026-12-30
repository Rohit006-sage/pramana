"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CalendarClock, Check, CircleHelp, Clock3, ExternalLink, Search, ShieldCheck, Sparkles, Star, Users, X } from "lucide-react";
import { connectionTabs, getStartupMatch, matchesTab, seededStartups, type ConnectionTab, type StartupRecord } from "@/lib/student-startups";
import { internships } from "@/lib/demo";

type Toast = (message: string) => void;

export default function StudentStartups({ detailId }: { detailId?: string }) {
  const [startups, setStartups] = useState(seededStartups);
  const [tab, setTab] = useState<ConnectionTab>(detailId ? "Connected" : "Connected");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [industry, setIndustry] = useState("All industries");
  const [stage, setStage] = useState("All stages");
  const [affiliation, setAffiliation] = useState("Any startup");
  const [mode, setMode] = useState("Any mode");
  const [domain, setDomain] = useState("Any domain");
  const [hiringNow, setHiringNow] = useState(false);
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState("non_payment");
  const [reportDetails, setReportDetails] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skillpass-startup-connections");
      if (saved) {
        const updates = JSON.parse(saved) as StartupRecord[];
        setStartups(seededStartups.map(seed => updates.find(item => item.id === seed.id) || seed));
      }
      const savedApplications = localStorage.getItem("skillpass-applications");
      if (savedApplications) {
        const applications = JSON.parse(savedApplications) as { id: number; status: string }[];
        setStartups(current => current.map(startup => {
          const application = applications.find(item => internships.find(job => job.id === item.id)?.company.toLowerCase() === startup.name.toLowerCase());
          const status = application && normalizeStatus(application.status);
          return status ? { ...startup, connected: true, status, activity: "Just now" } : startup;
        }));
      }
    } catch { setToast("We couldn’t load your saved view. Showing the latest demo data."); }
    setLoading(false);
    let active = true;
    const refresh = async () => {
      try {
        const [connectedResponse, discoverResponse] = await Promise.all([
          fetch("/api/student/startups?tab=Connected&limit=50", { cache: "no-store" }),
          fetch("/api/student/startups?tab=Discover&limit=50", { cache: "no-store" }),
        ]);
        if (!connectedResponse.ok || !discoverResponse.ok) {
          if (connectedResponse.status >= 500 || discoverResponse.status >= 500) setLoadError("We couldn’t refresh your startup connections.");
          return;
        }
        const [connectedData, discoverData] = await Promise.all([connectedResponse.json(), discoverResponse.json()]);
        if (!active) return;
        const records = [...connectedData.items, ...discoverData.items] as StartupRecord[];
        if (records.length || connectedData.total === 0) setStartups(records);
        if (detailId && isUuid(detailId)) {
          const detailResponse = await fetch(`/api/student/startups/${detailId}`, { cache: "no-store" });
          if (detailResponse.ok) {
            const data = await detailResponse.json();
            const company = data.startup;
            const role = company.internships?.find((item: { status: string }) => item.status === "approved");
            const existing = records.find(item => item.id === detailId);
            const completed = data.outcomes?.completedInternships || 0;
            const converted = data.outcomes?.convertedToFullTime || 0;
            const record: StartupRecord = { id: company.id, name: company.name, mark: company.name.split(/\s+/).map((part: string) => part[0]).join("").slice(0, 2).toUpperCase(), industry: company.industry, stage: company.stage || "Early stage", teamSize: company.team_size || "Team size not listed", description: company.description, website: company.website || "", verified: true, collegeStartup: company.is_college_startup, founder: company.founder_name || "", mentor: company.mentor_name || "", rating: completed > 0 && data.outcomes.averageRating ? `${data.outcomes.averageRating} / 5` : undefined, outcomes: `${completed} interns completed${converted ? `, ${converted} converted to full-time` : ""}`, status: data.status ? String(data.status).replaceAll("_", " ").replace(/\b\w/g, (letter: string) => letter.toUpperCase()) as StartupRecord["status"] : null, saved: data.saved, activity: data.history[0]?.when || "Recently", connected: existing?.connected ?? false, hiring: Boolean(role), domain: role?.required_skills?.[0] || "General", mode: role?.work_mode === "on_site" ? "On-site" : role?.work_mode ? role.work_mode[0].toUpperCase() + role.work_mode.slice(1) : "Remote", internship: role ? { title: role.title, duration: `${role.duration_weeks} weeks`, mode: role.work_mode, stipendType: role.stipend_type, skills: role.required_skills || [], certificate: data.certificateId } : undefined, history: data.history || [], invitationId: data.invitationId, invitationPending: data.invitationPending, matchScore: existing?.matchScore, matchReason: existing?.matchReason, missingSkills: existing?.missingSkills };
            setStartups(previous => previous.some(item => item.id === detailId) ? previous.map(item => item.id === detailId ? record : item) : [...previous, record]);
          }
        }
        setLoadError("");
      } catch { if (active) setLoadError("We couldn’t refresh your startup connections."); }
    };
    void refresh();
    const interval = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(interval); };
  }, [detailId]);

  const announce: Toast = message => { setToast(message); window.setTimeout(() => setToast(""), 3200); };
  const persist = (next: StartupRecord[]) => { setStartups(next); localStorage.setItem("skillpass-startup-connections", JSON.stringify(next)); };
  const updateStartup = (id: string, update: Partial<StartupRecord>) => persist(startups.map(item => item.id === id ? { ...item, ...update, activity: "Just now" } : item));
  const selected = detailId ? startups.find(item => item.id === detailId) : undefined;

  const counts = useMemo(() => Object.fromEntries(connectionTabs.map(item => [item, startups.filter(startup => matchesTab(startup, item)).length])) as Record<ConnectionTab, number>, [startups]);
  const visibleStartups = useMemo(() => {
    let result = startups.filter(startup => matchesTab(startup, tab));
    if (query.trim()) result = result.filter(startup => `${startup.name} ${startup.industry} ${startup.stage} ${startup.domain} ${startup.description}`.toLowerCase().includes(query.toLowerCase()));
    if (tab === "Discover") {
      if (industry !== "All industries") result = result.filter(item => item.industry === industry);
      if (stage !== "All stages") result = result.filter(item => item.stage === stage);
      if (affiliation === "College startups") result = result.filter(item => item.collegeStartup);
      if (affiliation === "External startups") result = result.filter(item => !item.collegeStartup);
      if (mode !== "Any mode") result = result.filter(item => item.mode === mode);
      if (domain !== "Any domain") result = result.filter(item => item.domain === domain);
      if (hiringNow) result = result.filter(item => item.hiring);
    }
    if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "match") result.sort((a, b) => getStartupMatch(b).total - getStartupMatch(a).total);
    else result.sort((a, b) => activityRank(b.activity) - activityRank(a.activity));
    return result;
  }, [startups, tab, query, sort, industry, stage, affiliation, mode, domain, hiringNow]);

  async function saveStartup(startup: StartupRecord) {
    if (isUuid(startup.id)) {
      const response = await fetch(`/api/student/startups/${startup.id}/save`, { method: startup.saved ? "DELETE" : "POST" });
      if (!response.ok) { announce("We couldn’t update this saved startup. Please try again."); return; }
    }
    if (startup.saved) {
      updateStartup(startup.id, { saved: false, connected: startup.status !== null, status: startup.status === "Saved" ? null : startup.status, history: startup.history.filter(item => item.title !== "Startup saved") });
      announce(`${startup.name} removed from Saved.`);
    } else {
      updateStartup(startup.id, { saved: true, connected: true, status: startup.status || "Saved", history: [{ title: "Startup saved", when: "Just now", detail: `You followed ${startup.name}.` }, ...startup.history] });
      announce(`${startup.name} saved to your startups.`);
    }
  }

  function applyToStartup(startup: StartupRecord) {
    updateStartup(startup.id, { connected: true, status: "Applied", invitationPending: false, history: [{ title: "Application submitted", when: "Just now", detail: `Your Skill Passport was shared with ${startup.name}.` }, ...startup.history] });
    announce(`Application started with ${startup.name}.`);
  }

  async function respondToInvite(startup: StartupRecord, accept: boolean) {
    if (startup.invitationId) {
      const response = await fetch(`/api/student/invitations/${startup.invitationId}/respond`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ response: accept ? "accepted" : "declined" }) });
      if (!response.ok) { announce("We couldn’t update this invitation. Please try again."); return; }
    }
    updateStartup(startup.id, { connected: true, status: accept ? "Applied" : "Invited", invitationPending: false, history: [{ title: accept ? "Invitation accepted" : "Invitation declined", when: "Just now", detail: accept ? "You can now continue your application." : "You declined the invitation." }, ...startup.history] });
    announce(accept ? `Invitation from ${startup.name} accepted.` : `Invitation from ${startup.name} declined.`);
  }

  async function submitReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    if (reportDetails.length > 1500) { announce("Please keep your note under 1,500 characters."); return; }
    try {
      const response = await fetch(`/api/student/startups/${selected.id}/report`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: reportReason, details: reportDetails }) });
      if (response.ok) announce("Thanks. Your report is with the placement team.");
      else if (response.status === 401 || response.status === 503) announce("Report saved for the demo. Connect your student account to send it to the placement team.");
      else announce("We couldn’t send the report just now. Please try again.");
    } catch { announce("Report saved for the demo. Connect your student account to send it to the placement team."); }
    setReporting(false); setReportDetails("");
  }

  if (detailId && selected) return <StartupDetail startup={selected} onSave={() => void saveStartup(selected)} onApply={() => selected.status === "Invited" ? void respondToInvite(selected, true) : applyToStartup(selected)} onReport={() => setReporting(true)} toast={toast} reporting={reporting} setReporting={setReporting} reason={reportReason} setReason={setReportReason} details={reportDetails} setDetails={setReportDetails} submitReport={submitReport} />;

  return <main className="student-startups-page">
    <header className="ss-topbar"><Link className="brand ss-brand" href="/"><span className="brandmark"><Building2 size={18}/></span><span>pramana<span style={{color:"#8aa295"}}>.</span></span></Link><span className="ss-workspace">Student workspace <span>·</span> Startups</span><Link className="ss-back" href="/student" aria-label="Back to student dashboard"><ArrowLeft size={16}/><span>Dashboard</span></Link></header>
    <StudentTopNav/>
    <section className="ss-content">
      <div className="ss-heading"><div><div className="eyebrow">YOUR NETWORK</div><h1>Your startups</h1><p>Startups you’ve applied to, been invited by, or are working with.</p></div><div className="ss-private"><ShieldCheck size={15}/> Private to you</div></div>
      <Link href="/invite-startup" style={{display:"inline-flex",alignItems:"center",margin:"0 0 14px",padding:"9px 12px",borderRadius:7,background:"#edf6ef",color:"#176b4d",textDecoration:"none",fontSize:12,fontWeight:700}}>Invite a startup ↗</Link>
      <div className="ss-controls"><label className="ss-search"><Search size={16}/><input aria-label="Search startups" placeholder="Search startups, industries, roles…" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={14}/></button>}</label><label className="ss-sort">Sort by<select aria-label="Sort startups" value={sort} onChange={event => setSort(event.target.value)}><option value="recent">Most recent activity</option><option value="name">Name</option><option value="match">Match score</option></select></label></div>
      <div className="ss-tabs" role="tablist" aria-label="Startup connections" onKeyDown={event => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); const index = connectionTabs.indexOf(tab); const next = connectionTabs[(index + (event.key === "ArrowRight" ? 1 : connectionTabs.length - 1)) % connectionTabs.length]; setTab(next); document.getElementById(tabId(next))?.focus(); } }}>
        {connectionTabs.map(item => <button key={item} id={tabId(item)} role="tab" aria-selected={tab === item} aria-controls="startup-panel" tabIndex={tab === item ? 0 : -1} className={`ss-tab ${tab === item ? "active" : ""}`} onClick={() => setTab(item)}>{item}<span>{counts[item]}</span></button>)}
      </div>
      {tab === "Discover" && <div className="ss-filters"><label>Industry<select aria-label="Filter industry" value={industry} onChange={event => setIndustry(event.target.value)}><option>All industries</option>{Array.from(new Set(startups.filter(item => item.verified).map(item => item.industry))).sort().map(item => <option key={item}>{item}</option>)}</select></label><label>Stage<select aria-label="Filter startup stage" value={stage} onChange={event => setStage(event.target.value)}><option>All stages</option>{Array.from(new Set(startups.filter(item => item.verified).map(item => item.stage))).sort().map(item => <option key={item}>{item}</option>)}</select></label><label>Type<select aria-label="Filter startup type" value={affiliation} onChange={event => setAffiliation(event.target.value)}><option>Any startup</option><option>College startups</option><option>External startups</option></select></label><label>Work mode<select aria-label="Filter work mode" value={mode} onChange={event => setMode(event.target.value)}><option>Any mode</option><option>Remote</option><option>Hybrid</option><option>On-site</option></select></label><label>Domain<select aria-label="Filter role domain" value={domain} onChange={event => setDomain(event.target.value)}><option>Any domain</option>{Array.from(new Set(startups.filter(item => item.verified).map(item => item.domain))).sort().map(item => <option key={item}>{item}</option>)}</select></label><label className="ss-checkbox"><input type="checkbox" checked={hiringNow} onChange={event => setHiringNow(event.target.checked)}/> Hiring now</label></div>}
      {loadError && <div className="ss-error" role="alert"><span>{loadError} Your saved connections are still here.</span><button type="button" onClick={() => window.location.reload()}>Retry</button></div>}
      <section id="startup-panel" className="ss-grid" role="tabpanel" aria-labelledby={tabId(tab)} aria-live="polite" tabIndex={0}>
        {loading && Array.from({length:4},(_,index)=><div className="ss-card ss-skeleton" key={`loading-${index}`} aria-hidden="true"><div className="ss-skeleton-row"><i/><span/></div><span/><span/><span/></div>)}
        {!loading && visibleStartups.map(startup => <StartupCard key={startup.id} startup={startup} onSave={() => void saveStartup(startup)} onApply={() => applyToStartup(startup)} onRespond={accept => void respondToInvite(startup, accept)} toast={announce}/>)}</section>
      {!loading && visibleStartups.length === 0 && <div className="ss-empty"><span className="ss-empty-icon"><Building2 size={20}/></span><h2>{counts[tab] === 0 ? emptyHeading(tab) : "No startups match those filters"}</h2><p>{counts[tab] === 0 ? emptyBody(tab) : "Try a different search or adjust your filters."}</p>{tab === "Connected" && counts.Connected === 0 ? <div className="ss-empty-actions"><Link className="btn" href="/student?view=Opportunities">Browse internships <ArrowRight size={14}/></Link><button className="btn secondary" onClick={() => setTab("Discover")}>Discover startups</button></div> : <button className="btn secondary" onClick={() => { setQuery(""); setIndustry("All industries"); setStage("All stages"); setAffiliation("Any startup"); setMode("Any mode"); setDomain("Any domain"); setHiringNow(false); }}>{tab === "Discover" ? "Reset filters" : "Explore internships"}</button>}</div>}
    </section>
    {toast && <div className="ss-toast" role="status" aria-live="polite">{toast}</div>}
    {reporting && selected && <div className="ss-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setReporting(false); }}><form className="ss-modal" onSubmit={submitReport}><div className="ss-modal-head"><div><div className="eyebrow">REPORT A CONCERN</div><h2>{selected.name}</h2></div><button type="button" className="ss-close" aria-label="Close report form" onClick={() => setReporting(false)}><X size={17}/></button></div><p>Reports go to your placement team for review. Please don’t include private contact information.</p><label>What happened?<select value={reportReason} onChange={event => setReportReason(event.target.value)}><option value="non_payment">Non-payment</option><option value="fake_posting">Fake or misleading posting</option><option value="exploitation">Exploitation or unsafe work</option><option value="inappropriate_behaviour">Inappropriate behaviour</option><option value="other">Other concern</option></select></label><label>Details <span>{reportDetails.length}/1,500</span><textarea rows={4} maxLength={1500} value={reportDetails} onChange={event => setReportDetails(event.target.value)} placeholder="Share details that will help the placement team review your report."/></label><button className="btn" type="submit">Send private report</button></form></div>}
  </main>;
}

function emptyHeading(tab: ConnectionTab) { return tab === "Connected" ? "You haven’t connected with any startup yet." : tab === "Applied" ? "No applications here yet." : tab === "Invited" ? "No invitations waiting." : tab === "Working with" ? "No active or completed internships yet." : tab === "Saved" ? "No saved startups yet." : "No new verified startups to discover."; }
function isUuid(value: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
function tabId(tab: ConnectionTab) { return `startup-tab-${tab.toLowerCase().replaceAll(" ", "-")}`; }
function normalizeStatus(status: string): StartupRecord["status"] { const normalized = status.toLowerCase().replaceAll("_", " "); const map: Record<string, NonNullable<StartupRecord["status"]>> = { applied: "Applied", shortlisted: "Shortlisted", interview: "Interview", selected: "Selected", "in progress": "In Progress", completed: "Completed", rejected: "Rejected" }; return map[normalized] || null; }
function activityRank(value: string) { if (value === "Just now" || value === "Today") return Date.now(); if (value === "Yesterday") return Date.now() - 86400000; const parsed = Date.parse(value.includes("T") ? value : `${value} ${new Date().getFullYear()}`); return Number.isNaN(parsed) ? 0 : parsed; }
function emptyBody(tab: ConnectionTab) { return tab === "Connected" ? "Explore verified opportunities or discover a team that fits your interests." : tab === "Invited" ? "When a founder invites you, you can review it here." : tab === "Working with" ? "Start an internship to see milestones and certificates here." : tab === "Saved" ? "Save startups to keep their teams and roles close by." : "Check back soon for more verified teams and open internships."; }

function StudentTopNav() { return <nav className="ss-student-nav" aria-label="Student navigation"><Link href="/student">Dashboard</Link><Link href="/student?view=My%20passport">Skill Passport</Link><Link href="/student?view=My%20passport#projects">Projects</Link><Link href="/student?view=Opportunities">Internships</Link><Link href="/student/startups" aria-current="page">Startups</Link><Link href="/student?view=Internship%20tracker">Tracker</Link></nav>; }

function StartupCard({ startup, onSave, onApply, onRespond, toast }: { startup: StartupRecord; onSave: () => void; onApply: () => void; onRespond: (accept: boolean) => void; toast: Toast }) {
  const match = getStartupMatch(startup);
  const saved = Boolean(startup.saved);
  return <article className="ss-card">
    <div className="ss-card-header"><div className={`ss-logo ${startup.collegeStartup ? "college" : ""}`}>{startup.mark}</div><div className="ss-company"><div className="ss-company-title"><h2>{startup.name}</h2>{startup.verified && <span className="ss-badge verified"><BadgeCheck size={12}/> Verified</span>}{startup.collegeStartup && <span className="ss-badge college">College startup</span>}</div><p>{startup.industry} <span>·</span> {startup.stage} <span>·</span> {startup.teamSize}</p></div><span className="ss-activity"><Clock3 size={12}/>{startup.activity}</span></div>
    <p className="ss-description">{startup.description}</p>
    <div className="ss-state-row">{startup.status && <StatusChip status={startup.status}/ >}{startup.hiring && <span className="ss-hiring">Hiring now</span>}{startup.status === "Interview" && <span className="ss-interview"><CalendarClock size={12}/> Interview scheduled</span>}</div>
    {startup.internship && <div className="ss-role"><div><strong>{startup.internship.title}</strong><span>{startup.internship.duration} <i>·</i> {startup.internship.mode} <i>·</i> {startup.internship.stipendType}</span></div>{startup.status !== "Saved" && <span className="ss-role-tag">Your role</span>}</div>}
    {startup.hiring && <div className="ss-match"><div className="ss-match-score"><strong>{match.total}%</strong><span>match</span></div><p><Sparkles size={13}/><span><b>Why this match</b>{match.reason}</span></p></div>}
    <div className="ss-next"><span className="ss-next-icon"><ArrowRight size={14}/></span><span><b>Next up</b>{nextAction(startup)}</span>{nextLink(startup) && <Link href={nextLink(startup)!} aria-label={`Open next action for ${startup.name}`}><ArrowRight size={15}/></Link>}</div>
    {startup.status === "Rejected" && <div className="ss-encouragement"><p>One decision doesn’t define your progress. A stronger project signal can help next time.</p><Link href="/student">Improve your Skill Passport <ArrowRight size={13}/></Link></div>}
    <div className="ss-card-actions"><Link className="btn secondary" href={`/student/startups/${startup.id}`}>View startup <ArrowRight size={13}/></Link><button type="button" className={`btn secondary ss-save ${saved ? "is-saved" : ""}`} onClick={onSave} aria-label={`${saved ? "Unsave" : "Save"} ${startup.name}`}>{saved ? <Check size={14}/> : <Star size={14}/>} {saved ? "Saved" : "Save"}</button>{startup.status === "Invited" && startup.invitationPending ? <><button className="btn ss-primary" onClick={() => onRespond(true)}>Respond <ArrowRight size={13}/></button><button className="ss-decline" onClick={() => onRespond(false)}>Decline</button></> : startup.status === "In Progress" ? <Link className="btn ss-primary" href="/dashboard?role=Student">Open tracker <ArrowRight size={13}/></Link> : startup.status === "Completed" && startup.internship?.certificate ? <Link className="btn ss-primary" href={`/verify/${startup.internship.certificate}`}>View certificate <ArrowRight size={13}/></Link> : startup.status === "Interview" ? <button className="btn ss-primary" onClick={() => toast("Interview details: May 21 · 2:30 PM. Check your email for the meeting link.")}>Interview details <ArrowRight size={13}/></button> : startup.status === "Rejected" ? <Link className="btn ss-primary" href="/student">Improve passport <ArrowRight size={13}/></Link> : startup.status === "Applied" || startup.status === "Shortlisted" || startup.status === "Selected" ? <Link className="btn ss-primary" href={`/student/startups/${startup.id}#history`}>View application <ArrowRight size={13}/></Link> : startup.hiring ? <button className="btn ss-primary" onClick={onApply}>Apply to a role <ArrowRight size={13}/></button> : <Link className="btn ss-primary" href={`/student/startups/${startup.id}`}>View details <ArrowRight size={13}/></Link>}</div>
  </article>;
}

function StatusChip({ status }: { status: StartupRecord["status"] }) {
  if (!status) return null;
  const tone = status === "Invited" ? "amber" : status === "Rejected" ? "muted" : status === "In Progress" || status === "Completed" || status === "Selected" ? "green" : status === "Interview" ? "teal" : "neutral";
  return <span className={`ss-status ${tone}`}>{status === "In Progress" && <span className="ss-status-dot"/>}{status}</span>;
}

function nextAction(startup: StartupRecord) {
  if (startup.status === "In Progress") return `Complete Week ${startup.internship?.week || 2} milestone`;
  if (startup.status === "Interview") return "Interview scheduled · May 21, 2:30 PM";
  if (startup.status === "Invited") return startup.invitationPending ? "Respond to the founder’s invitation" : "You declined this invitation";
  if (startup.status === "Completed") return startup.internship?.certificate ? "Your verified certificate is ready" : "Your completion is recorded; certificate details will appear here.";
  if (startup.status === "Rejected") return "Build on this feedback for your next application";
  if (startup.status === "Saved" || !startup.status) return startup.hiring ? "An open role matches your profile" : "Keep this team on your radar";
  if (startup.status === "Selected") return "Review your offer and internship details";
  if (startup.status === "Shortlisted") return "The team is reviewing your application";
  return "Application received · we’ll keep you posted";
}

function nextLink(startup: StartupRecord) {
  if (startup.status === "Completed" && startup.internship?.certificate) return `/verify/${startup.internship.certificate}`;
  if (startup.status === "In Progress") return "/dashboard?role=Student";
  return null;
}

function StartupDetail({ startup, onSave, onApply, onReport, toast, reporting, setReporting, reason, setReason, details, setDetails, submitReport }: { startup: StartupRecord; onSave: () => void; onApply: () => void; onReport: () => void; toast: string; reporting: boolean; setReporting: (value: boolean) => void; reason: string; setReason: (value: string) => void; details: string; setDetails: (value: string) => void; submitReport: (event: React.FormEvent<HTMLFormElement>) => void }) {
  const match = getStartupMatch(startup);
  return <main className="student-startups-page"><header className="ss-topbar"><Link className="brand ss-brand" href="/"><span className="brandmark"><Building2 size={18}/></span><span>pramana<span style={{color:"#8aa295"}}>.</span></span></Link><span className="ss-workspace">Student workspace <span>·</span> Startups</span><Link className="ss-back" href="/student/startups"><ArrowLeft size={16}/><span>Your startups</span></Link></header><section className="ss-content ss-detail-content"><Link className="ss-backlink" href="/student/startups"><ArrowLeft size={14}/> All startups</Link><div className="ss-detail-hero"><div className="ss-logo large">{startup.mark}</div><div className="ss-detail-title"><div className="ss-company-title"><h1>{startup.name}</h1>{startup.verified && <span className="ss-badge verified"><BadgeCheck size={12}/> Verified</span>}{startup.collegeStartup && <span className="ss-badge college">College startup</span>}</div><p>{startup.industry} · {startup.stage} · {startup.teamSize}</p><div className="ss-detail-links">{startup.website && <a href={startup.website} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Website</a>}{startup.rating && <span><Star size={13}/> {startup.rating} from past interns</span>}</div></div><button className={`btn secondary ss-save ${startup.status === "Saved" && startup.connected ? "is-saved" : ""}`} onClick={onSave}>{startup.status === "Saved" && startup.connected ? <Check size={14}/> : <Star size={14}/>} {startup.status === "Saved" && startup.connected ? "Saved" : "Save startup"}</button></div>
    <div className="ss-detail-grid"><div className="ss-detail-main"><section className="ss-detail-panel"><h2>About {startup.name}</h2><p>{startup.description}</p><div className="ss-detail-facts"><div><span>Industry</span><strong>{startup.industry}</strong></div><div><span>Stage</span><strong>{startup.stage}</strong></div><div><span>Team</span><strong>{startup.teamSize}</strong></div><div><span>Founded by</span><strong>{startup.founder || "Team profile coming soon"}</strong></div><div><span>Mentor</span><strong>{startup.mentor || "Not listed"}</strong></div></div>{startup.rating && <p className="ss-ratings-note"><Star size={14}/> {startup.rating} average intern rating · shown after completed internships</p>}</section>
      <section className="ss-detail-panel" id="history"><div className="ss-panel-title"><div><h2>Your history</h2><p>Only your activity with this team is shown.</p></div><StatusChip status={startup.status}/></div>{startup.history.length ? <ol className="ss-timeline">{startup.history.map((event,index)=><li key={`${event.title}-${index}`}><span className="ss-timeline-dot"/><div><strong>{event.title}</strong><time>{event.when}</time><p>{event.detail}</p></div></li>)}</ol> : <p className="ss-muted">Your applications, invitations, milestones and certificates will appear here.</p>}{startup.internship?.certificate && <Link className="ss-certificate-link" href={`/verify/${startup.internship.certificate}`}><BadgeCheck size={15}/> View verified internship certificate <ArrowRight size={13}/></Link>}</section>
      <section className="ss-detail-panel"><div className="ss-panel-title"><div><h2>Open internships</h2><p>Match scores use skills, availability and project evidence—not CGPA.</p></div><span className="ss-hiring">{startup.hiring ? "Hiring now" : "No open roles"}</span></div>{startup.hiring && startup.internship ? <div className="ss-open-role"><div className="ss-open-role-head"><div><h3>{startup.internship.title}</h3><p>{startup.internship.duration} · {startup.internship.mode} · {startup.internship.stipendType}</p></div><strong className="ss-open-match">{match.total}%<small>match</small></strong></div><div className="ss-why"><b>Why this match</b><p>{match.reason}</p></div>{match.missing.length > 0 && <div className="ss-missing"><b>Skills to build</b><div>{match.missing.map(skill=><span key={skill}>{skill}</span>)}</div></div>}<button className="btn" onClick={onApply}>Apply with your Skill Passport <ArrowRight size={14}/></button></div> : <p className="ss-muted">This team doesn’t have a verified opening right now. Save it to hear about future roles.</p>}</section></div>
      <aside className="ss-detail-aside"><section className="ss-detail-panel ss-outcomes"><div className="ss-outcome-icon"><Users size={16}/></div><h2>Past intern outcomes</h2><p>{startup.outcomes}</p><small>Aggregate outcomes only. No personal student information is shown.</small></section><section className="ss-detail-panel ss-next-panel"><div className="eyebrow">YOUR CONNECTION</div><StatusChip status={startup.status}/><p>{nextAction(startup)}</p>{startup.status === "Invited" ? <button className="btn" onClick={onApply}>Respond to invitation</button> : startup.status === "Completed" && startup.internship?.certificate ? <Link className="btn" href={`/verify/${startup.internship.certificate}`}>View certificate</Link> : startup.status === "In Progress" ? <Link className="btn" href="/dashboard?role=Student">Open internship tracker</Link> : startup.hiring ? <button className="btn" onClick={onApply}>Apply to another role</button> : null}<button className="ss-report-link" onClick={onReport}><CircleHelp size={13}/> Report this startup</button></section><div className="ss-detail-note"><ShieldCheck size={15}/><p>Your Skill Passport and application are only shared when you choose to apply.</p></div></aside></div></section>{toast && <div className="ss-toast" role="status" aria-live="polite">{toast}</div>}{reporting && <div className="ss-modal-backdrop" onMouseDown={event => {if (event.target === event.currentTarget) setReporting(false);}}><form className="ss-modal" onSubmit={submitReport}><div className="ss-modal-head"><div><div className="eyebrow">REPORT A CONCERN</div><h2>{startup.name}</h2></div><button type="button" className="ss-close" onClick={() => setReporting(false)} aria-label="Close report form"><X size={17}/></button></div><p>Reports go to your placement team for review. Please don’t include private contact information.</p><label>What happened?<select value={reason} onChange={event => setReason(event.target.value)}><option value="non_payment">Non-payment</option><option value="fake_posting">Fake or misleading posting</option><option value="exploitation">Exploitation or unsafe work</option><option value="inappropriate_behaviour">Inappropriate behaviour</option><option value="other">Other concern</option></select></label><label>Details <span>{details.length}/1,500</span><textarea rows={4} maxLength={1500} value={details} onChange={event => setDetails(event.target.value)} placeholder="Share details that will help the placement team review your report."/></label><button className="btn" type="submit">Send private report</button></form></div>}</main>;
}
