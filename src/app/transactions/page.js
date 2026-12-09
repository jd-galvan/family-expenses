import { requireSession } from "@/lib/auth";
import Transactions from "./Transactions";

export default async function TransactionsPage({ searchParams }) {
  const { defaultCurrency } = await requireSession();
  const { type } = await searchParams;
  const initialType = type === "income" ? "income" : "expense";

  return <Transactions key={initialType} initialType={initialType} defaultCurrency={defaultCurrency} />;
}
