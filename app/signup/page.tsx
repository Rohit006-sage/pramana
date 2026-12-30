import RoleAuthForm from "@/components/RoleAuthForm";
import { isDemoMode } from "@/lib/auth/demo-session";

export default function SignupPage() {
  return <RoleAuthForm mode="signup" initialRole={null} demoMode={isDemoMode()}/>;
}
