import { requireSession } from "@/lib/auth";
import Dashboard from "./Dashboard";

export default async function DashboardPage() {
  await requireSession();
  return <Dashboard />;
}
