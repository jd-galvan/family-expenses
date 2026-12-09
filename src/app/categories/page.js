import { requireSession } from "@/lib/auth";
import Categories from "./Categories";

export default async function CategoriesPage({ searchParams }) {
  await requireSession();
  const { type } = await searchParams;
  const initialType = type === "income" ? "income" : "expense";

  return <Categories key={initialType} initialType={initialType} />;
}
