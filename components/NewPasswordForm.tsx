"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { updatePassword } from "@/app/auth-actions";

export default function NewPasswordForm() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return <main className="auth-page"><section className="auth-card"><Link className="brand auth-brand" href="/"><span className="brandmark">P</span><span>pramana<span style={{color:"#8aa295"}}>.</span></span></Link><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Choose a new password</h1><p className="auth-intro">Use at least 8 characters for your Pramana account.</p><form className="auth-form" action={formData => { setError(""); startTransition(() => { void updatePassword(formData).catch(reason => setError(reason instanceof Error ? reason.message : "Could not update your password.")); }); }}><label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} required placeholder="At least 8 characters"/></label>{error && <div className="auth-message error" role="alert">{error}</div>}<button className="btn auth-submit" type="submit" disabled={pending}>{pending ? "Updating…" : "Update password"}</button></form></section></main>;
}
