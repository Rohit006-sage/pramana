"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { createDemoToken, demoCookieName, isDemoMode, type AppRole } from "@/lib/auth/demo-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const routeByRole: Record<AppRole, string> = { student: "/student", startup: "/startup", admin: "/admin" };

function roleValue(value: FormDataEntryValue | null): AppRole | null {
  return value === "student" || value === "startup" || value === "admin" ? value : null;
}

function allowedStudentEmail(email: string) {
  const domain = (process.env.ALLOWED_EMAIL_DOMAIN || "amrita.edu").toLowerCase().replace(/^@/, "");
  return email.trim().toLowerCase().split("@").at(-1) === domain;
}

function isAdminEmail(email: string) {
  const allowlist = (process.env.ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  return allowlist.includes(email.trim().toLowerCase());
}

function credentialMatches(value: string, expected: string | undefined) {
  if (!expected) return false;
  const actualBytes = Buffer.from(value);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

async function startDemoSession(role: AppRole) {
  const token = await createDemoToken(role);
  const cookieStore = await cookies();
  cookieStore.set(demoCookieName, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 8 * 60 * 60 });
}

export async function demoLogin(formData: FormData) {
  if (!isDemoMode()) redirect("/login?error=demo-disabled");
  const account = formData.get("account");
  const role: AppRole | null = account === "arjun" ? "student" : account === "pramana-company" ? "startup" : null;
  if (!role) redirect("/login?error=choose-role");
  await startDemoSession(role);
  redirect(routeByRole[role]);
}

export async function signIn(formData: FormData) {
  const role = roleValue(formData.get("role"));
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!role) return { error: "Choose a role to continue." };
  if (!email || !password) return { error: "Enter your email and password." };
  if (isDemoMode()) {
    const demoRole: AppRole | null = role === "student" && credentialMatches(email, process.env.DEMO_STUDENT_EMAIL) && credentialMatches(password, process.env.DEMO_STUDENT_PASSWORD)
      ? "student"
      : role === "startup" && credentialMatches(email, process.env.DEMO_COMPANY_EMAIL) && credentialMatches(password, process.env.DEMO_COMPANY_PASSWORD)
        ? "startup"
        : null;
    if (demoRole) {
      await startDemoSession(demoRole);
      redirect(routeByRole[demoRole]);
    }
  }
  if (role === "admin" && !isAdminEmail(email)) return { error: "Unable to sign in with those details." };
  if (role === "student" && !allowedStudentEmail(email)) return { error: "Unable to sign in with those details." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Password sign-in needs Supabase configuration. Use a demo login below." };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Unable to sign in with those details." };
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  if (profileError || !profile || profile.role !== role || (role === "student" && !data.user.email_confirmed_at)) {
    await supabase.auth.signOut();
    return { error: "Unable to sign in with those details." };
  }
  redirect(routeByRole[profile.role as AppRole]);
}

export async function signUp(formData: FormData) {
  const role = roleValue(formData.get("role"));
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!role || role === "admin") return { error: "Choose Student or Startup. College accounts are created by an administrator." };
  if (name.length < 2) return { error: "Enter your full name." };
  if (!email.includes("@")) return { error: "Enter a valid email address." };
  if (role === "student" && !allowedStudentEmail(email)) return { error: `Use your college email ending in @${process.env.ALLOWED_EMAIL_DOMAIN || "amrita.edu"}.` };
  if (role === "student") {
    const department = String(formData.get("department") || "").trim();
    const year = Number(formData.get("year"));
    if (!department || !Number.isInteger(year) || year < 1 || year > 8) return { error: "Enter your department and year of study." };
  }
  if (password.length < 8) return { error: "Choose a password with at least 8 characters." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Signup needs Supabase configuration. Demo accounts are available below." };
  const metadata: Record<string, string> = { display_name: name, role };
  if (role === "student") {
    metadata.department = String(formData.get("department") || "").trim();
    metadata.year_of_study = String(formData.get("year") || "");
  }
  if (role === "startup") {
    const companyName = String(formData.get("companyName") || "").trim();
    const industry = String(formData.get("industry") || "").trim();
    const stage = String(formData.get("stage") || "").trim();
    const website = String(formData.get("website") || "").trim();
    const description = String(formData.get("description") || "").trim();
    const startupAffiliation = String(formData.get("startupAffiliation") || "external");
    if (!companyName || !industry || !stage || !description) return { error: "Complete your company name, industry, stage and description." };
    Object.assign(metadata, { company_name: companyName, industry, stage, website, description, startup_affiliation: startupAffiliation });
  }
  const { error } = await supabase.auth.signUp({ email, password, options: { data: metadata, emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback` } });
  if (error) return { error: "Unable to create an account with those details. Check your email or sign in." };
  return { success: role === "student" ? "Check your college inbox to verify your email." : "Check your inbox to verify your email. Your company will be reviewed before you can post." };
}

export async function sendPasswordReset(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email.includes("@")) return { error: "Enter the email address on your account." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Password reset is unavailable until Supabase is configured." };
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback?next=/login/reset` });
  if (error) return { error: error.message };
  return { success: "If an account uses that email, a reset link is on its way." };
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") || "");
  if (password.length < 8) return { error: "Choose a password with at least 8 characters." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Password updates are unavailable until Supabase is configured." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/login?password-updated=1");
}

export async function signOut() {
  const cookieStore = await cookies();
  cookieStore.delete(demoCookieName);
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}
