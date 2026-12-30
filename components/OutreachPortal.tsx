"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Copy, Download, FileUp, Mail, Plus, Save, Search, ShieldCheck, X } from "lucide-react";
import { normalizeWebsiteDomain, parseOutreachCsv, renderOutreachTemplate, safeCsvCell } from "@/lib/outreach";
import { signOut } from "@/app/auth-actions";

type Stage = "target" | "invited" | "opened" | "signed_up" | "approved" | "posted_need" | "hired_intern" | "declined" | "do_not_contact";
type Prospect = { id: string; name: string; website: string | null; website_domain?: string | null; industry: string; stage: string; source: string; business_contact_name: string | null; business_contact_email: string | null; status: Stage; notes?: string; updated_at?: string; outreach_log?: { id: string; channel: string; summary: string; created_at: string }[] };
type Template = { id: string; name: string; channel: "email" | "whatsapp" | "linkedin"; purpose: "first_invite" | "follow_up" | "how_it_works" | "thank_you"; subject: string; body: string };
type Dnc = { id: string; contact_type: "email" | "domain"; contact_value: string; reason: string };
const stages: Stage[] = ["target", "invited", "opened", "signed_up", "approved", "posted_need", "hired_intern", "declined", "do_not_contact"];
const sampleProspects: Prospect[] = [
  { id: "demo-1", name: "Orbit Labs", website: "https://orbit.example", website_domain: "orbit.example", industry: "Climate tech", stage: "Pre-seed", source: "alumni", business_contact_name: "Asha Rao", business_contact_email: "asha@orbit.example", status: "target", updated_at: "2026-10-10T09:00:00.000Z", outreach_log: [] },
  { id: "demo-2", name: "Northstar Mobility", website: "https://northstar.example", website_domain: "northstar.example", industry: "Mobility", stage: "Seed", source: "faculty", business_contact_name: "Kiran Das", business_contact_email: "kiran@northstar.example", status: "invited", updated_at: "2026-10-09T09:00:00.000Z", outreach_log: [{ id: "l1", channel: "email", summary: "Intro email sent by placement team", created_at: "2026-10-09T09:00:00.000Z" }] },
  { id: "demo-3", name: "MediLoop", website: "https://mediloop.example", website_domain: "mediloop.example", industry: "Healthtech", stage: "Series A", source: "manual", business_contact_name: "Asha Nair", business_contact_email: "asha@mediloop.example", status: "approved", updated_at: "2026-10-08T09:00:00.000Z", outreach_log: [] },
];
const demoTemplates: Template[] = [
  { id: "template-first-email", name: "First invite · email", channel: "email", purpose: "first_invite", subject: "A simple way to meet verified student builders", body: "Hi {{founder}},\n\nI’m {{sender}} with {{college}}. We’re inviting {{startup}} to meet students who can show verified project work, not just a résumé. Pramana is free for startups in this pilot.\n\nWould you be open to a short conversation?\n\nBest,\n{{sender}}" },
  { id: "template-followup", name: "Follow-up · email", channel: "email", purpose: "follow_up", subject: "Following up · {{startup}} and Pramana", body: "Hi {{founder}},\n\nJust following up on my note about Pramana. Founders can create a clear internship brief, review proof-backed student profiles, and keep communication consent-based.\n\nBest,\n{{sender}}" },
  { id: "template-whatsapp", name: "First invite · WhatsApp", channel: "whatsapp", purpose: "first_invite", subject: "", body: "Hi {{founder}}, this is {{sender}} from {{college}}. We’re inviting {{startup}} to meet college-verified student builders on Pramana. It’s free for this pilot. Open to a short chat?" },
];
const templateValues = { college: "Amrita", sender: "Placement team", founder: "Founder", startup: "Startup" };
const statusLabel = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase());
const keys = { prospects: "pramana-demo-outreach-prospects-v1", templates: "pramana-demo-outreach-templates-v1", dnc: "pramana-demo-outreach-dnc-v1" };

export default function OutreachPortal({ demo }: { demo: boolean }) {
  const [items, setItems] = useState<Prospect[]>(demo ? sampleProspects : []);
  const [templates, setTemplates] = useState<Template[]>(demo ? demoTemplates : []);
  const [dnc, setDnc] = useState<Dnc[]>([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(!demo);
  const [newOpen, setNewOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [draftSubject, setDraftSubject] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [dncValue, setDncValue] = useState("");
  const [dncType, setDncType] = useState<"email" | "domain">("email");
  const [form, setForm] = useState({ name: "", website: "", industry: "", stage: "", source: "manual", business_contact_name: "", business_contact_email: "" });
  const [busy, setBusy] = useState(false);
  const current = items.find(item => item.id === selected) || null;
  const currentTemplate = templates.find(item => item.id === templateId) || templates[0];
  const renderedSubject = renderOutreachTemplate(draftSubject, { ...templateValues, startup: current?.name || "Startup", founder: current?.business_contact_name || "Founder" });
  const renderedBody = renderOutreachTemplate(draftBody, { ...templateValues, startup: current?.name || "Startup", founder: current?.business_contact_name || "Founder" });
  const visible = useMemo(() => items.filter(item => (filter === "all" || item.status === filter) && `${item.name} ${item.industry} ${item.stage} ${item.business_contact_name || ""} ${item.business_contact_email || ""}`.toLowerCase().includes(query.toLowerCase())), [items, filter, query]);
  const counts = useMemo(() => Object.fromEntries(stages.map(stage => [stage, items.filter(item => item.status === stage).length])) as Record<Stage, number>, [items]);

  useEffect(() => {
    if (demo) {
      try {
        const saved = localStorage.getItem(keys.prospects); if (saved) setItems(JSON.parse(saved));
        const savedTemplates = localStorage.getItem(keys.templates); if (savedTemplates) setTemplates(JSON.parse(savedTemplates));
        const savedDnc = localStorage.getItem(keys.dnc); if (savedDnc) setDnc(JSON.parse(savedDnc));
      } catch { setNotice("Demo browser data could not be loaded. Showing sample records."); }
      setLoading(false); return;
    }
    fetch("/api/admin/outreach", { cache: "no-store" }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load the outreach workspace.");
      setItems(result.items || []); setTemplates(result.templates || []); setDnc(result.doNotContact || []);
    }).catch(error => setNotice(error instanceof Error ? error.message : "Could not load outreach data.")).finally(() => setLoading(false));
  }, [demo]);

  function persist(next: Prospect[]) { setItems(next); if (demo) localStorage.setItem(keys.prospects, JSON.stringify(next)); }
  function persistTemplates(next: Template[]) { setTemplates(next); if (demo) localStorage.setItem(keys.templates, JSON.stringify(next)); }
  function persistDnc(next: Dnc[]) { setDnc(next); if (demo) localStorage.setItem(keys.dnc, JSON.stringify(next)); }
  function toast(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 5000); }
  async function post(payload: Record<string, unknown>) {
    const response = await fetch("/api/admin/outreach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Outreach action failed.");
    return result;
  }

  async function addProspect(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    try {
      if (demo) {
        const domain = form.website ? normalizeWebsiteDomain(form.website) : "";
        if (domain && items.some(item => item.website_domain === domain)) throw new Error("A prospect already exists for that website domain.");
        const email = form.business_contact_email.trim().toLowerCase();
        const blocked = dnc.some(entry => entry.contact_value.toLowerCase() === email || (entry.contact_type === "domain" && entry.contact_value.toLowerCase() === domain));
        persist([{ ...form, id: crypto.randomUUID(), website: form.website || null, website_domain: domain, source: form.source, business_contact_name: form.business_contact_name || null, business_contact_email: email || null, status: blocked ? "do_not_contact" : "target", updated_at: new Date().toISOString(), outreach_log: [] }, ...items]);
      } else {
        const result = await post({ action: "create", prospect: form });
        if (result.duplicate) throw new Error("A prospect already exists for that website domain.");
        setItems(currentItems => [result.data, ...currentItems]);
      }
      setForm({ name: "", website: "", industry: "", stage: "", source: "manual", business_contact_name: "", business_contact_email: "" }); setNewOpen(false); toast("Prospect saved. It has not been contacted.");
    } catch (error) { toast(error instanceof Error ? error.message : "Could not save prospect."); }
    finally { setBusy(false); }
  }

  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    setBusy(true);
    try {
      if (file.size > 1_000_000) throw new Error("CSV must be under 1 MB.");
      const csv = await file.text();
      if (demo) {
        const rows = parseOutreachCsv(csv); let duplicateCount = 0;
        const added: Prospect[] = [];
        for (const row of rows) {
          const domain = row.website ? normalizeWebsiteDomain(row.website) : "";
          if (domain && (items.some(item => item.website_domain === domain) || added.some(item => item.website_domain === domain))) { duplicateCount++; continue; }
          const email = row.business_contact_email || "";
          const blocked = dnc.some(entry => (entry.contact_type === "email" && entry.contact_value.toLowerCase() === email.toLowerCase()) || (entry.contact_type === "domain" && entry.contact_value.toLowerCase() === domain));
          added.push({ ...row, id: crypto.randomUUID(), website: row.website || null, website_domain: domain, business_contact_name: row.business_contact_name || null, business_contact_email: email || null, status: blocked ? "do_not_contact" : "target", updated_at: new Date().toISOString(), outreach_log: [] });
        }
        persist([...added, ...items]); toast(`Imported ${added.length}; skipped ${duplicateCount} duplicate domains. Demo data is local to this browser.`);
      } else {
        const result = await post({ action: "import", csv }); await refresh(); toast(`Imported ${result.imported}; skipped ${result.duplicates} duplicate domains; ${result.blocked} matched opt-outs.`);
      }
    } catch (error) { toast(error instanceof Error ? error.message : "CSV import failed."); }
    finally { setBusy(false); }
  }

  async function refresh() {
    const response = await fetch("/api/admin/outreach", { cache: "no-store" }); const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not refresh prospects.");
    setItems(result.items || []); setTemplates(result.templates || []); setDnc(result.doNotContact || []);
  }

  function openComposer(item: Prospect) {
    setSelected(item.id); const chosen = templates.find(template => template.purpose === "first_invite") || templates[0];
    if (chosen) { setTemplateId(chosen.id); setDraftSubject(chosen.subject); setDraftBody(chosen.body); }
  }
  function selectTemplate(id: string) { const chosen = templates.find(template => template.id === id); setTemplateId(id); if (chosen) { setDraftSubject(chosen.subject); setDraftBody(chosen.body); } }
  async function saveTemplate() {
    if (!currentTemplate) return;
    const updated = { ...currentTemplate, subject: draftSubject, body: draftBody };
    try {
      if (demo) persistTemplates(templates.map(item => item.id === updated.id ? updated : item));
      else {
        const response = await fetch("/api/admin/outreach", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated) }); const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not save this template.");
        setTemplates(currentItems => currentItems.map(item => item.id === result.id ? result : item));
      }
      toast("Template updated.");
    } catch (error) { toast(error instanceof Error ? error.message : "Could not save this template."); }
  }
  async function copyDraft() {
    try { await navigator.clipboard.writeText(`${renderedSubject ? `${renderedSubject}\n\n` : ""}${renderedBody}`); toast("Draft copied. Review it and send it yourself in your email or messaging app."); }
    catch { toast("Clipboard access is unavailable. Select and copy the draft text manually."); }
  }
  async function markSent() {
    if (!current || current.status === "do_not_contact") return;
    setBusy(true);
    try {
      if (demo) persist(items.map(item => item.id === current.id ? { ...item, status: item.status === "target" ? "invited" : item.status, updated_at: new Date().toISOString(), outreach_log: [{ id: crypto.randomUUID(), channel: currentTemplate?.channel || "email", summary: "Marked sent by a human in demo", created_at: new Date().toISOString() }, ...(item.outreach_log || [])] } : item));
      else { await post({ action: "mark_sent", prospect_id: current.id, channel: currentTemplate?.channel || "email", template_id: currentTemplate?.id || null, summary: "Human marked the reviewed draft as sent." }); await refresh(); }
      setSelected(null); toast("Outreach action logged. Pramana did not send the message.");
    } catch (error) { toast(error instanceof Error ? error.message : "Could not log outreach."); }
    finally { setBusy(false); }
  }
  async function updateStatus(item: Prospect, status: Stage) {
    if (status === "do_not_contact") return;
    if (demo) persist(items.map(row => row.id === item.id ? { ...row, status, updated_at: new Date().toISOString() } : row));
    else try { await post({ action: "update_status", prospect_id: item.id, status }); await refresh(); } catch (error) { toast(error instanceof Error ? error.message : "Could not update status."); }
  }
  async function addDnc(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    try {
      const value = dncType === "email" ? dncValue.trim().toLowerCase() : normalizeWebsiteDomain(dncValue);
      if (demo) {
        const next = [{ id: crypto.randomUUID(), contact_type: dncType, contact_value: value, reason: "Added by placement admin" }, ...dnc]; persistDnc(next);
        persist(items.map(item => (dncType === "email" ? item.business_contact_email?.toLowerCase() === value : item.website_domain === value) ? { ...item, status: "do_not_contact" } : item));
      } else { const result = await post({ action: "add_dnc", contact_type: dncType, contact_value: value, reason: "Added by placement admin" }); setDnc(currentList => [result, ...currentList]); await refresh(); }
      setDncValue(""); toast("Opt-out saved. Matching prospects are blocked from outreach.");
    } catch (error) { toast(error instanceof Error ? error.message : "Could not save opt-out."); }
    finally { setBusy(false); }
  }
  async function removeDnc(id: string) {
    if (demo) persistDnc(dnc.filter(item => item.id !== id));
    else try { await post({ action: "remove_dnc", id }); setDnc(currentList => currentList.filter(item => item.id !== id)); } catch (error) { toast(error instanceof Error ? error.message : "Could not remove opt-out."); }
  }
  function exportCsv() {
    const header = ["name", "website", "industry", "stage", "source", "business_contact_name", "business_contact_email", "status"];
    const lines = [header.map(safeCsvCell).join(","), ...visible.map(item => header.map(key => safeCsvCell(item[key as keyof Prospect])).join(","))];
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" })); link.download = "pramana-startup-prospects.csv"; link.click(); URL.revokeObjectURL(link.href);
  }

  return <div className="ap-outreach"><header className="ap-topbar"><div className="ap-breadcrumb"><Link href="/admin">Placement workspace</Link><span>/</span><strong>Startup outreach</strong></div><div className="ap-top-actions"><span className="ap-demo-tag">{demo ? "LOCAL DEMO" : "ADMIN"}</span><Link className="ap-button secondary" href="/for-startups">Founder page</Link><form action={signOut}><button className="ap-signout">Sign out</button></form></div></header>
    <main className="ao-content"><Link href="/admin" className="ao-back"><ArrowLeft size={14}/> Admin overview</Link><div className="ao-heading"><div><div className="ap-eyebrow">STARTUP OUTREACH · HUMAN-LED</div><h1>Build the right founder pipeline.</h1><p>Track introductions, review responses, and keep every contact opt-out safe.</p></div><div className="ao-actions"><button className="ap-button secondary" onClick={exportCsv}><Download size={14}/> Export CSV</button><label className="ap-button secondary ao-upload"><FileUp size={14}/> {busy ? "Working…" : "Import CSV"}<input aria-label="Import startup prospects CSV" type="file" accept=".csv,text/csv" onChange={importCsv} disabled={busy}/></label><button className="ap-button" onClick={() => setNewOpen(value => !value)}><Plus size={15}/> Add prospect</button></div></div>
    <div className={`ap-demo-note ${demo ? "" : "ao-live-note"}`}><ShieldCheck size={15}/><span>{demo ? "Demo workspace · records are stored only in this browser. They are not shared with the placement team." : "Live workspace · records are stored in Supabase. Messages are never sent by Pramana."}</span></div>
    <section className="ao-funnel" aria-label="Prospect funnel">{stages.slice(0, 8).map(stage => <button key={stage} className={filter === stage ? "selected" : ""} onClick={() => setFilter(filter === stage ? "all" : stage)}><span>{statusLabel(stage)}</span><strong>{counts[stage] || 0}</strong></button>)}</section>
    {newOpen && <form className="ao-panel ao-form" onSubmit={addProspect}><div className="ao-panel-head"><div><h2>Add a prospect</h2><p>Use a public or admin-provided business contact. Adding a prospect never contacts them.</p></div><button type="button" className="ao-close" onClick={() => setNewOpen(false)} aria-label="Close"><X size={17}/></button></div><div className="ao-fields"><label>Company name<input required minLength={2} maxLength={120} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></label><label>Website<input type="url" maxLength={500} placeholder="https://" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })}/></label><label>Industry<input maxLength={80} value={form.industry} onChange={e => setForm({ ...form, industry: e.target.value })}/></label><label>Stage<input maxLength={60} value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value })}/></label><label>Business contact<input maxLength={120} value={form.business_contact_name} onChange={e => setForm({ ...form, business_contact_name: e.target.value })}/></label><label>Business email<input type="email" maxLength={254} value={form.business_contact_email} onChange={e => setForm({ ...form, business_contact_email: e.target.value })}/></label><label>Source<select value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>{[["manual","Manual"],["aic_ace","AIC / ACE"],["alumni","Alumni"],["faculty","Faculty"],["student_referral","Student referral"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label></div><button className="ap-button" disabled={busy}><Plus size={14}/> Save prospect</button></form>}
    {notice && <div className="ao-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}
    <div className="ao-toolbar"><label className="ap-search"><Search size={15}/><input aria-label="Search prospects" placeholder="Search company, industry, contact…" value={query} onChange={e => setQuery(e.target.value)}/></label><label className="ao-filter">Stage <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All stages</option>{stages.map(stage => <option key={stage} value={stage}>{statusLabel(stage)}</option>)}</select></label><span className="ao-total">{visible.length} prospect{visible.length === 1 ? "" : "s"}</span></div>
    <section className="ao-panel ao-table-panel"><div className="ao-table-head"><h2>Prospects</h2><span>Latest update</span></div>{loading ? <p className="ao-empty">Loading outreach records…</p> : visible.length ? <div className="ao-table">{visible.map(item => <article className="ao-row" key={item.id}><div className="ao-company"><span className="ao-mark">{item.name.slice(0,2).toUpperCase()}</span><div><strong>{item.name}</strong><small>{item.industry}{item.stage ? ` · ${item.stage}` : ""}</small><small>{item.business_contact_name || "No business contact"}{item.business_contact_email ? ` · ${item.business_contact_email}` : ""}</small></div></div><span className="ao-source">{statusLabel(item.source)}</span><label className={`ao-status ${item.status}`}><span className="sr-only">Stage</span><select value={item.status} aria-label={`Stage for ${item.name}`} onChange={e => void updateStatus(item, e.target.value as Stage)} disabled={item.status === "do_not_contact"}><option value={item.status}>{statusLabel(item.status)}</option>{stages.filter(stage => stage !== item.status && stage !== "do_not_contact").map(stage => <option key={stage} value={stage}>{statusLabel(stage)}</option>)}</select></label><span className="ao-updated">{item.updated_at ? new Date(item.updated_at).toLocaleDateString() : "—"}</span><button className="ap-button secondary ao-contact" disabled={item.status === "do_not_contact"} onClick={() => openComposer(item)}><Mail size={13}/> Draft</button></article>)}</div> : <p className="ao-empty">No prospects match this view. Add a prospect or import a capped CSV file.</p>}</section>
    <section className="ao-panel ao-dnc"><div className="ao-panel-head"><div><h2>Do-not-contact list</h2><p>Opt-outs are honored for future outreach and match existing prospects.</p></div><span className="ap-count-pill">{dnc.length} entries</span></div><form className="ao-dnc-form" onSubmit={addDnc}><select aria-label="Opt-out type" value={dncType} onChange={e => setDncType(e.target.value as "email" | "domain")}><option value="email">Email</option><option value="domain">Company domain</option></select><input required aria-label="Opt-out email or domain" placeholder={dncType === "email" ? "person@company.example" : "company.example"} value={dncValue} onChange={e => setDncValue(e.target.value)}/><button className="ap-button secondary" disabled={busy}>Add opt-out</button></form>{dnc.map(item => <div className="ao-dnc-row" key={item.id}><span><strong>{item.contact_value}</strong><small>{item.contact_type}</small></span><button className="ao-remove" onClick={() => void removeDnc(item.id)} aria-label={`Remove ${item.contact_value} from opt-out list`}><X size={15}/></button></div>)}</section>
    </main>
    {current && <div className="ao-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}><section className="ao-composer" role="dialog" aria-modal="true" aria-labelledby="ao-compose-title"><div className="ao-panel-head"><div><div className="ap-eyebrow">HUMAN SEND · NO AUTOMATION</div><h2 id="ao-compose-title">Draft for {current.name}</h2></div><button className="ao-close" onClick={() => setSelected(null)} aria-label="Close draft"><X size={17}/></button></div><p className="ao-consent-note"><ShieldCheck size={14}/> Check opt-out status and review the message. Pramana will not send it.</p><label>Template<select value={templateId} onChange={e => selectTemplate(e.target.value)}>{templates.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>{currentTemplate?.channel === "email" && <label>Subject<input value={draftSubject} maxLength={200} onChange={e => setDraftSubject(e.target.value)}/></label>}<label>Draft message<textarea rows={9} maxLength={5000} value={draftBody} onChange={e => setDraftBody(e.target.value)}/></label><small className="ao-placeholder-help">Placeholders: {"{{startup}}"}, {"{{founder}}"}, {"{{college}}"}, {"{{sender}}"}. The draft is editable; review before use.</small><div className="ao-compose-actions"><button className="ap-button secondary" onClick={() => void saveTemplate()}><Save size={14}/> Save template</button><button className="ap-button secondary" onClick={() => void copyDraft()}><Copy size={14}/> Copy draft</button><button className="ap-button" disabled={busy || current.status === "do_not_contact"} onClick={() => void markSent()}><Check size={14}/> Mark as sent</button></div><p className="ao-log-caption">“Mark as sent” records that a human completed outreach in their own email or messaging app.</p></section></div>}
    </div>;
}
