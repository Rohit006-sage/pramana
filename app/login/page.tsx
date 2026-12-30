import RoleAuthForm from "@/components/RoleAuthForm";
import { isDemoMode } from "@/lib/auth/demo-session";

export default function LoginPage() {
  return <RoleAuthForm mode="login" initialRole={null} demoMode={isDemoMode()}/>;
}
