import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

/** What a list shows when it has nothing in it: an icon and a line, in the middle of the space. */
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] text-[color:var(--muted-foreground,var(--muted))]">
        <Inbox className="h-6 w-6" strokeWidth={1.5} aria-hidden />
      </span>
      <p className="max-w-sm text-sm text-[color:var(--muted-foreground,var(--muted))]">{children}</p>
    </div>
  );
}
