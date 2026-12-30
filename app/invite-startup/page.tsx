"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Building2, ShieldCheck } from "lucide-react";
import "./invite-startup.css";

type Session = { role?: string | null; demo?: boolean };
export default function InviteStartupPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [fields, setFields] = useState({ name: "", website: "", industry: "", contactName: "", contactEmail: "", note: "" });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/session").then(r => r.ok ? r.json() : null).then(value => setSession(value || {})).catch(() => setSession({})); }, []);
  function change(key: keyof typeof fields, value: string) { setFields(current => ({ ...current, [key]: value })); }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setStatus("");
    try {
      if (session?.demo) {
        const key = "pramana-demo-startup-referrals-v1";
        const existing = JSON.parse(localStorage.getItem(key) || "[]") as unknown[];
        localStorage.setItem(key, JSON.stringify([{ ...fields, createdAt: new Date().toISOString(), status: "pending review" }, ...existing].slice(0, 100)));
        setStatus("Saved in this browser's demo data only. A real referral requires a Supabase account; the company was not contacted.");
      } else {
        const response = await fetch("/api/referrals/startups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not submit your referral.");
        setStatus(result.message);
      }
      setFields({ name: "", website: "", industry: "", contactName: "", contactEmail: "", note: "" });
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not submit your referral."); }
    finally { setBusy(false); }
  }
  return <main className="referral-page"><header><Link href="/" className="referral-brand"><Building2 size={18}/> pramana<span>.</span></Link><Link href="/student"><ArrowLeft size={15}/> Back to workspace</Link></header><section className="referral-card"><div className="eyebrow">GROW THE CAMPUS NETWORK</div><h1>Know a startup that should meet student builders?</h1><p>Share a business contact you’re authorized to refer. The placement team reviews it first. This form never sends a message.</p>{!session?.role && <div className="referral-signin">Sign in before submitting a referral. <Link href="/login">Go to sign in</Link></div>}<form onSubmit={submit}><label>Company name<input required minLength={2} maxLength={120} value={fields.name} onChange={e => change("name", e.target.value)} /></label><label>Website <span>Optional</span><input type="url" maxLength={500} placeholder="https://company.example" value={fields.website} onChange={e => change("website", e.target.value)} /></label><label>Industry<input maxLength={80} value={fields.industry} onChange={e => change("industry", e.target.value)} placeholder="e.g. Climate tech" /></label><div className="referral-two"><label>Business contact name<input maxLength={120} value={fields.contactName} onChange={e => change("contactName", e.target.value)} /></label><label>Business contact email<input type="email" required maxLength={254} value={fields.contactEmail} onChange={e => change("contactEmail", e.target.value)} /></label></div><label>Context for the placement team <span>Optional</span><textarea rows={3} maxLength={1000} value={fields.note} onChange={e => change("note", e.target.value)} placeholder="How do you know this organization?" /></label><div className="referral-privacy"><ShieldCheck size={15}/><span>Business contact details are visible only to placement admins. No automated outreach.</span></div>{status && <div className="referral-status" role="status">{status}</div>}<button disabled={busy || !session?.role}>{busy ? "Submitting…" : "Send for admin review"}</button></form></section></main>;
}
