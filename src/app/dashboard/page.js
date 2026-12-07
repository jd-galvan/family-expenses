import { requireSession } from "@/lib/auth";
import Dashboard from "./Dashboard";

export default async function DashboardPage() {
  const { defaultCurrency } = await requireSession();
  return <Dashboard defaultCurrency={defaultCurrency} />;
}
