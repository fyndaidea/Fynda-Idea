import { EmptyState } from "@/components/ui/empty-state";
import { ListTools } from "@/components/ui/list-tools";
import { listCategorySummaries } from "@/lib/db/categories-db";
import { CategoryCard } from "@/components/content/CategoryCard";
import { pageDescClass, pageTitleClass } from "@/lib/ui-classes";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Categories",
  description: "Browse ideas by category on Fynda Idea.",
};

export default async function CategoriesPage() {
  const categories = await listCategorySummaries().catch(() => []);

  return (
    <main className="bg-[color:var(--background)]">
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-4 sm:px-5 lg:px-6 lg:pt-5">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className={pageTitleClass}>Categories</h1>
            <p className={`${pageDescClass} max-w-2xl text-[15px] leading-6`}>
              Explore ideas by theme — from products and marketplaces to AI and ops.
            </p>
          </div>
        </div>

        {categories.length > 0 ? (
          <ListTools placeholder="Search categories…" noun={["category", "categories"]}>
            <div data-list className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          </ListTools>
        ) : (
          <EmptyState>No categories published yet.</EmptyState>
        )}
      </div>
    </main>
  );
}
