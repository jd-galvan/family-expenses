import { requireSession } from "@/lib/auth";
import Transactions from "./Transactions";

export default async function TransactionsPage() {
  await requireSession();
  return <Transactions />;
}
