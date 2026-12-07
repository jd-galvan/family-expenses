import { redirect } from "next/navigation";
import { getPasswordHash, hasSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  if (await hasSession()) redirect("/dashboard");
  const needsSetup = !(await getPasswordHash());
  const ownerName = process.env.APP_OWNER_NAME?.trim();
  return <LoginForm needsSetup={needsSetup} ownerName={ownerName} />;
}
