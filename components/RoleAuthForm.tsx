"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Building2, GraduationCap, ShieldCheck } from "lucide-react";
import { demoLogin, sendPasswordReset, signIn, signUp } from "@/app/auth-actions";

type Role = "student" | "startup" | "admin";
type Result = { error?: string; success?: string } | void;
const roles: { id: Role; name: string; detail: string; icon: typeof GraduationCap }[] = [
  { id: "student", name: "Student", detail: "Build your Skill Passport, find projects, get internships.", icon: GraduationCap },
  { id: "startup", name: "Startup / Company", detail: "Post internships and hire verified, skilled students.", icon: Building2 },
  { id: "admin", name: "College / Placement cell", detail: "Verify, monitor and improve placement outcomes.", icon: ShieldCheck },
];
const WalkScene = dynamic(() => import("@/components/WalkScene"), { ssr: false });

export default function RoleAuthForm({ mode, initialRole, demoMode, reset = false }: { mode: "login" | "signup"; initialRole: Role | null; demoMode: boolean; reset?: boolean }) {
  const [role, setRole] = useState<Role | null>(reset ? initialRole || "student" : initialRole);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [pending, startTransition] = useTransition();
  const signup = mode === "signup" && !reset;

  function chooseRole(next: Role) {
    setRole(next);
    setMessage("");
    const url = new URL(window.location.href);
    url.searchParams.set("role", next);
    window.history.replaceState({}, "", url);
  }

  function changeRole() {
    setRole(null);
    setMessage("");
    const url = new URL(window.location.href);
    url.searchParams.delete("role");
    window.history.replaceState({}, "", url);
  }

  async function submit(action: (data: FormData) => Promise<Result>, data: FormData) {
    const result = await action(data);
    if (result && "error" in result && result.error) { setMessage(result.error); setIsError(true); }
    else if (result && "success" in result && result.success) { setMessage(result.success); setIsError(false); }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role) return;
    const data = new FormData(event.currentTarget);
    data.set("role", role);
    setMessage("");
    startTransition(() => { void submit(reset ? sendPasswordReset : signup ? signUp : signIn, data); });
  }

  return <main className="auth-page auth-page-cinematic">
    <WalkScene/><div className="auth-cinematic-dim" aria-hidden="true"/>
    <section className="auth-card">
      <Link className="brand auth-brand" href="/"><span className="brandmark"><GraduationCap size={19}/></span><span>pramana<span style={{color:"#8aa295"}}>.</span></span></Link>
      <div className="eyebrow">{reset ? "ACCOUNT RECOVERY" : signup ? "GET STARTED" : "WELCOME BACK"}</div>
      <h1>{reset ? "Reset your password" : signup ? "Make your work count." : "Sign in to Pramana"}</h1>
      <p className="auth-intro">{reset ? "We’ll email you a secure link to choose a new password." : signup ? "Choose how you’ll use Pramana. Your role controls your workspace." : "Choose your workspace, then continue with your account."}</p>
      {!reset && <div className={`auth-roles ${signup ? "signup-roles" : ""}`} role="group" aria-label={signup ? "Choose who you are joining as" : "Choose who you are signing in as"}>{roles.filter(item => !signup || item.id !== "admin").map(({ id, name, detail, icon: Icon }) => <button type="button" key={id} aria-pressed={role === id} className={`auth-role ${role === id ? "selected" : ""}`} onClick={() => chooseRole(id)}><Icon size={17}/><span><strong>{name}</strong><small>{detail}</small></span></button>)}</div>}
      {!reset && !role && <p className="auth-role-prompt" role="status">Select a role to continue. You can change it before signing in.</p>}
      {role && (signup && role === "admin" ? <div className="auth-notice">College accounts are provisioned by an administrator. <Link href="/login?role=admin">Sign in instead</Link>.</div> : <form className="auth-form" onSubmit={handleSubmit}>
        {signup && <label>Full name<input name="name" autoComplete="name" required minLength={2} placeholder="Your name"/></label>}
        <label>{role === "admin" ? "Authorized email" : role === "student" ? "College email" : "Email address"}<input name="email" type="email" autoComplete="email" required placeholder={role === "student" ? "you@amrita.edu" : "you@example.com"}/></label>
        {!reset && <label>Password<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : undefined} placeholder={signup ? "At least 8 characters" : "Your password"}/></label>}
        {signup && role === "student" && <div className="auth-two"><label>Department<input name="department" required placeholder="e.g. Computer Science"/></label><label>Year of study<select name="year" required defaultValue=""><option value="" disabled>Select year</option>{[1,2,3,4].map(year=><option key={year} value={year}>Year {year}</option>)}</select></label></div>}
        {signup && role === "startup" && <>
          <label>Company name<input name="companyName" required placeholder="Your startup"/></label>
          <label>Startup affiliation<select name="startupAffiliation" defaultValue="external"><option value="college">Amrita-affiliated</option><option value="external">External startup</option></select></label>
          <div className="auth-two"><label>Industry<input name="industry" required placeholder="e.g. Climate tech"/></label><label>Stage<select name="stage" required defaultValue=""><option value="" disabled>Select stage</option>{["Idea / pre-seed","Seed","Series A","Growth"].map(item=><option key={item}>{item}</option>)}</select></label></div>
          <label>Website <span className="optional">Optional</span><input name="website" type="url" placeholder="https://"/></label>
          <label>What are you building?<textarea name="description" required rows={3} placeholder="A short description of your product and team"/></label>
        </>}
        {reset && <input type="hidden" name="role" value={role}/>}
        {message && <div className={`auth-message ${isError ? "error" : "success"}`} role="status">{message}</div>}
        <button className="btn auth-submit" type="submit" disabled={pending}>{pending ? "Please wait…" : reset ? "Send reset link" : signup ? "Create account" : "Sign in"}</button>
      </form>)}
      {!reset && role && <button type="button" className="auth-change-role" onClick={changeRole}>Change role</button>}
      {!reset && role && <div className="auth-links">{signup ? <>Already have an account? <Link href={`/login?role=${role}`}>Sign in</Link></> : <>New to Pramana? <Link href={`/signup?role=${role}`}>Create an account</Link>{role === "admin" && <> · <Link href="/forgot-password">Forgot password?</Link></>}</>}</div>}
      {!reset && !signup && role !== "admin" && <div className="auth-links auth-reset"><Link href="/forgot-password">Forgot password?</Link></div>}
      {demoMode && !signup && !reset && <div className="demo-logins"><div className="auth-divider"><span>TRY A DEMO ACCOUNT</span></div>{[["arjun","Arjun Menon · Student"],["pramana-company","Pramana Demo Company · Startup"]].map(([account,label])=><form action={demoLogin} key={account}><input type="hidden" name="account" value={account}/><button className="demo-login" type="submit">{label}<span>→</span></button></form>)}</div>}
      {reset && <div className="auth-links"><Link href="/login">Back to sign in</Link></div>}
      <div className="auth-foot"><ShieldCheck size={13}/> College-verified identity · Mentor-verified work</div>
    </section>
  </main>;
}
