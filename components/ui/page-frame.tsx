import type { ReactNode } from "react";
import { pageDescClass, pageTitleClass } from "@/lib/ui-classes";

/** The same margins and title block as the other list pages. */
export function Frame({ title, description, children }: { title?: string; description?: string; children: ReactNode }) {
  return (
    <div className="bg-[color:var(--background)]">
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-12 pt-6 sm:pt-8">
        {title ? (
          <div className="mb-8">
            <h1 className={pageTitleClass}>{title}</h1>
            {description ? <p className={`${pageDescClass} max-w-2xl text-[15px] leading-6`}>{description}</p> : null}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
