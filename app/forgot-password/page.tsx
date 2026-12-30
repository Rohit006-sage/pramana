import RoleAuthForm from "@/components/RoleAuthForm";
import { isDemoMode } from "@/lib/auth/demo-session";

export default function ForgotPasswordPage() {
  return <RoleAuthForm mode="login" initialRole="student" demoMode={isDemoMode()} reset/>;
}
