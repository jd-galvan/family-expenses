import { requireSession } from "@/lib/auth";
import Transactions from "./Transactions";

export default async function TransactionsPage() {
  const { defaultCurrency } = await requireSession();
  return <Transactions defaultCurrency={defaultCurrency} />;
}
