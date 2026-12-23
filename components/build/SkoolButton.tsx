import { ExternalLink } from "lucide-react";
import { SKOOL_COMMUNITY_URL, SKOOL_LINK_IS_PLACEHOLDER } from "@/lib/build-community";

/** The page's one call to action. Shows a plain notice until the community link is set. */
export function SkoolButton({ label = "Join on Skool" }: { label?: string }) {
  if (!SKOOL_COMMUNITY_URL) {
    return (
      <span className="inline-flex h-11 items-center rounded-full border border-dashed border-[color:var(--card-border)] bg-[color:var(--card)] px-6 text-[14px] font-semibold text-[color:var(--muted-foreground,var(--muted))]">
        Skool community link coming soon
      </span>
    );
  }
  const link = (
    <a
      href={SKOOL_COMMUNITY_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-11 items-center gap-2 rounded-full bg-[color:var(--accent)] px-6 text-[14px] font-semibold text-white shadow-[0_1px_6px_var(--accent-glow)] transition hover:bg-[color:var(--accent-hover)]"
    >
      {SKOOL_LINK_IS_PLACEHOLDER ? "View placeholder community" : label}
      <ExternalLink className="h-4 w-4" strokeWidth={2} aria-hidden />
    </a>
  );
  if (!SKOOL_LINK_IS_PLACEHOLDER) return link;
  return (
    <span className="flex flex-col items-start gap-2">
      {link}
      <span className="max-w-sm text-[12px] text-[color:var(--muted-foreground,var(--muted))]">
        Placeholder link to Maker School, an unrelated community. It is not the Fynda Build cohort.
      </span>
    </span>
  );
}
