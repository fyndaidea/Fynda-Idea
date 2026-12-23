import { EmptyState } from "@/components/ui/empty-state";
import { ListTools } from "@/components/ui/list-tools";
import type { Metadata } from "next";
import { CollectionIdeaRow } from "@/components/content/CollectionIdeaRow";
import { listIdeas } from "@/lib/db/ideas-db";
import { pageDescClass, pageTitleClass } from "@/lib/ui-classes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Featured ideas", description: "Ideas picked by the Fynda team." };

export default async function FeaturedPage() {
  const ideas = await listIdeas({ featuredOnly: true, limit: 100 }).catch(() => []);

  return (
    <main className="bg-[color:var(--background)]">
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-4 sm:px-5 lg:px-6 lg:pt-5">
        <div className="mb-8">
          <h1 className={pageTitleClass}>Featured</h1>
          <p className={`${pageDescClass} max-w-2xl text-[15px] leading-6`}>Ideas hand-picked by the Fynda team.</p>
        </div>
        <ListTools placeholder="Search ideas…" noun={["idea", "ideas"]}>
          {ideas.length ? (
            <div data-list className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ideas.map((idea) => (
                <CollectionIdeaRow key={idea.slug} idea={idea} />
              ))}
            </div>
          ) : (
            <EmptyState>No featured ideas yet.</EmptyState>
          )}
        </ListTools>
      </div>
    </main>
  );
}
