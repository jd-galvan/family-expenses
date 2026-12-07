import { requireSession } from "@/lib/auth";
import Categories from "./Categories";

export default async function CategoriesPage() {
  await requireSession();
  return <Categories />;
}
