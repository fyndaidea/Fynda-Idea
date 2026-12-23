"use client";

import { SquareCard } from "@/components/ui/square-card";
import { IdeaPreviewLink } from "@/components/directory/IdeaPreviewLink";

export type CollectionIdeaRowData = {
  slug: string;
  title: string;
  summary: string;
  categories?: string[];
  featured?: boolean;
};

/** Idea row on collection/category pages — matches Tech's CollectionToolRow density. */
export function CollectionIdeaRow({ idea }: { idea: CollectionIdeaRowData }) {
  const initials = idea.title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <SquareCard
      overlay={(className) => <IdeaPreviewLink idea={idea} className={className}><span className="sr-only">{idea.title}</span></IdeaPreviewLink>}
      logo={
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-gradient-to-br from-[color:var(--accent)] to-[#e82b2b] text-[11px] font-bold text-white" aria-hidden>
          {initials}
        </div>
      }
      title={idea.title}
      featured={idea.featured}
      meta={idea.categories?.slice(0, 2).join(" · ")}
      tagline={idea.summary}
      more={<IdeaPreviewLink idea={idea} className="text-sm font-semibold text-[color:var(--accent)] hover:underline">View full details</IdeaPreviewLink>}
    />
  );
}
