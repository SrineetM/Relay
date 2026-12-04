import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Create account | Relay" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
