import { notFound } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";

const colors = [
  ["Background", "--bg"], ["Surface", "--surface"], ["Nested surface", "--surface-2"],
  ["Border", "--border"], ["Primary ink", "--ink"], ["Secondary ink", "--ink-2"],
  ["Primary", "--primary"], ["Accent", "--accent"], ["Verified", "--accent-soft"],
  ["Pending", "--amber-soft"], ["Danger", "--danger-soft"], ["Information", "--info-soft"],
] as const;

export default function UiGalleryPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="ui-gallery">
      <header className="ui-gallery-header">
        <div><p className="ui-gallery-eyebrow">PRAMANA · DESIGN SYSTEM</p><h1>Interface gallery</h1><p>Token and interaction review in the active theme.</p></div>
        <ThemeToggle />
      </header>
      <section className="ui-gallery-section">
        <h2>Color tokens</h2>
        <div className="ui-gallery-colors">{colors.map(([label, token]) => <div className="ui-gallery-color" key={token}><span style={{ background: `var(${token})` }} /><strong>{label}</strong><code>{token}</code></div>)}</div>
      </section>
      <section className="ui-gallery-section">
        <h2>Actions</h2>
        <div className="ui-gallery-row"><button className="ui-gallery-primary">Primary action</button><button className="ui-gallery-secondary">Secondary</button><button className="ui-gallery-link">Text action</button><button className="ui-gallery-primary" disabled>Disabled</button></div>
      </section>
      <section className="ui-gallery-section">
        <h2>Form controls</h2>
        <div className="ui-gallery-form"><label>Search<input placeholder="Search skills or startups" /></label><label>Availability<select defaultValue=""><option value="" disabled>Select hours per week</option><option>8 hours</option><option>12 hours</option></select></label><label>Short note<textarea placeholder="Add context for your application" rows={3} /></label></div>
      </section>
      <section className="ui-gallery-section">
        <h2>Evidence and status</h2>
        <div className="ui-gallery-row"><span className="ui-gallery-badge verified">✓ College verified</span><span className="ui-gallery-badge mentor">✓ Mentor verified</span><span className="ui-gallery-badge pending">◷ Pending review</span><span className="ui-gallery-badge neutral">Applied</span></div>
        <article className="ui-gallery-card"><div><p className="ui-gallery-eyebrow">VERIFIED PROJECT</p><h3>Campus Companion · AI Study Planner</h3><p>Built an AI-powered study planner with a measurable student outcome.</p></div><span className="ui-gallery-badge mentor">✓ Mentor verified</span></article>
      </section>
      <style>{`
        .ui-gallery{min-height:100vh;background:var(--bg);color:var(--ink);padding:clamp(20px,5vw,64px);font-family:var(--sans)}
        .ui-gallery-header{max-width:1120px;margin:0 auto 36px;display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
        .ui-gallery h1{font-size:clamp(32px,5vw,48px);letter-spacing:-.04em;margin:4px 0 8px}.ui-gallery h2{font-size:20px;margin:0 0 18px}.ui-gallery h3{font-size:17px;margin:2px 0 8px}
        .ui-gallery p{color:var(--ink-2);margin:0}.ui-gallery-eyebrow{font-size:11px!important;letter-spacing:.1em;color:var(--accent)!important;font-weight:700;margin:0 0 8px!important}
        .ui-gallery-section{max-width:1120px;margin:0 auto 20px;padding:24px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-panel);box-shadow:var(--shadow-card)}
        .ui-gallery-colors{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:12px}.ui-gallery-color{display:grid;gap:6px;font-size:13px}.ui-gallery-color span{height:48px;border:1px solid var(--border);border-radius:8px}.ui-gallery-color code{font-size:11px;color:var(--ink-3)}
        .ui-gallery-row{display:flex;align-items:center;flex-wrap:wrap;gap:12px}.ui-gallery button{min-height:44px;padding:0 18px;border-radius:8px;font:600 14px var(--sans);cursor:pointer}.ui-gallery-primary{background:var(--primary);color:var(--primary-ink);border:1px solid var(--primary)}.ui-gallery-primary:disabled{opacity:.5;cursor:not-allowed}.ui-gallery-secondary{background:var(--surface);color:var(--ink);border:1px solid var(--border)}.ui-gallery-link{background:transparent;color:var(--accent);border:0}.ui-gallery button:focus-visible,.ui-gallery input:focus-visible,.ui-gallery select:focus-visible,.ui-gallery textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
        .ui-gallery-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.ui-gallery-form label{display:grid;gap:8px;font-size:13px;font-weight:600}.ui-gallery-form label:last-child{grid-column:1/-1}.ui-gallery input,.ui-gallery select,.ui-gallery textarea{width:100%;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-2);color:var(--ink);font:400 14px var(--sans)}
        .ui-gallery-badge{display:inline-flex;align-items:center;min-height:30px;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:600}.ui-gallery-badge.verified,.ui-gallery-badge.mentor{background:var(--accent-soft);color:var(--accent)}.ui-gallery-badge.pending{background:var(--amber-soft);color:var(--amber)}.ui-gallery-badge.neutral{background:var(--surface-2);color:var(--ink-2);border:1px solid var(--border)}
        .ui-gallery-card{margin-top:18px;border:1px solid var(--border);border-radius:12px;padding:18px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;background:var(--surface-2)}
        @media(max-width:600px){.ui-gallery-header{align-items:center}.ui-gallery-section{padding:18px}.ui-gallery-form{grid-template-columns:1fr}.ui-gallery-form label:last-child{grid-column:auto}.ui-gallery-card{display:grid}}
      `}</style>
    </main>
  );
}
