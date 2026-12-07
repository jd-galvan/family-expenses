import { redirect } from "next/navigation";
import { getPasswordHash, hasSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  if (await hasSession()) redirect("/dashboard");
  return <LoginForm needsSetup={!await getPasswordHash()} />;
}
