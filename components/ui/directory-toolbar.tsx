"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CONTROL, FilterPopover, FilterSelect } from "@/components/ui/directory-controls";
import { LayoutSwitcher } from "@/components/ui/layout-switcher";
import { LETTER_GROUPS, NAME_SORTS, inLetterGroup, useDomList } from "@/lib/dom-list";

const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(" ");

/**
 * The one toolbar for list pages, under the page title: search on the left; sort, filters and
 * layout on the right, all in one row; the result count underneath. Every page shows all of them:
 * where a page supplies no sort or filters of its own, these work on the cards or rows on screen.
 */
export function DirectoryToolbar({
  search,
  onSearch,
  onSubmit,
  domSearch = false,
  placeholder,
  sort,
  filters,
  view,
  count,
  shown,
  total,
  suffix,
  noun = ["item", "items"],
}: {
  search: string;
  onSearch: (value: string) => void;
  /** Set where searching waits for Enter. */
  onSubmit?: () => void;
  /** The page does no searching itself: hide the cards or rows that do not match. */
  domSearch?: boolean;
  placeholder: string;
  sort?: { value: string; options: readonly { id: string; label: string }[]; onChange: (value: string) => void };
  /** `count` is how many filters are narrowing the results. */
  filters?: { count: number; onClear: () => void; children: ReactNode };
  view?: ReactNode;
  /** A ready-made line, for when a number is not what belongs here. */
  count?: string;
  /** How many match, where the page knows and the list on screen is only part of them. */
  shown?: number;
  total?: number;
  /** Added after the count. */
  suffix?: string;
  noun?: [string, string];
}) {
  const root = useRef<HTMLDivElement>(null);
  const [ownSort, setOwnSort] = useState("default");
  const [letter, setLetter] = useState("");
  const list = useDomList(root, {
    sort: sort ? null : ownSort,
    matches: (name, text) => (filters || inLetterGroup(name, letter)) && (!domSearch || text.includes(search.trim().toLowerCase())),
  });
  const sorting = sort ?? { value: ownSort, options: NAME_SORTS, onChange: setOwnSort };
  const filtering = filters ?? {
    count: letter ? 1 : 0,
    onClear: () => setLetter(""),
    children: (
      <FilterSelect label="Starts with" value={letter} active={Boolean(letter)} onChange={setLetter}>
        <option value="">Any first letter</option>
        {LETTER_GROUPS.map((group) => (
          <option key={group} value={group}>Starts with {group}</option>
        ))}
      </FilterSelect>
    ),
  };
  const matched = shown ?? (count === undefined ? list.shown : undefined);
  const known = total ?? (shown === undefined ? list.total : undefined);
  // Where only the matches are known, the last unfiltered number is the total.
  const narrowed = Boolean(search.trim()) || filtering.count > 0;
  const [seen, setSeen] = useState<number | undefined>(undefined);
  if (!narrowed && matched !== undefined && matched !== seen) setSeen(matched);
  const all = known ?? seen;
  const format = (value: number) => value.toLocaleString("en-US");
  const counted =
    matched === undefined
      ? count
      : `${all !== undefined && narrowed && matched < all ? `${format(matched)}/${format(all)}` : format(matched)} ${(all ?? matched) === 1 ? noun[0] : noun[1]}${suffix ? ` · ${suffix}` : ""}`;

  // A page with filter tags gives the count a place at the right of that row.
  const [slot, setSlot] = useState<Element | null>(null);
  useEffect(() => {
    const find = () => setSlot(document.querySelector("main [data-count-slot]"));
    find();
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  const countLine = (
    <p aria-live="polite" className={cn("text-[12.5px] tabular-nums text-[color:var(--muted-foreground,var(--muted))]", slot ? "whitespace-nowrap" : "min-h-[1.25rem] px-4 text-left")}>
      {counted}
    </p>
  );

  return (
    <div ref={root} data-toolbar className="space-y-2">
      <div className="relative flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onKeyDown={onSubmit ? (e) => e.key === "Enter" && onSubmit() : undefined}
          enterKeyHint={onSubmit ? "search" : undefined}
          placeholder={placeholder}
          aria-label={placeholder}
          className={cn(CONTROL, "w-full min-w-0 px-4 placeholder:text-[color:var(--muted-foreground,var(--muted))] md:w-auto md:max-w-md md:flex-1")}
        />
        <div className="flex items-center gap-2 md:ml-auto">
          <FilterSelect label="Sort by" value={sorting.value} onChange={sorting.onChange}>
            {sorting.options.map((option) => (
              <option key={option.id} value={option.id}>Sort: {option.label}</option>
            ))}
          </FilterSelect>
          <FilterPopover count={filtering.count} onClear={filtering.onClear}>
            {filtering.children}
          </FilterPopover>
        </div>
        <div data-toolbar-actions className="ml-auto flex items-center gap-2 empty:hidden md:ml-0" />
        <div className="ml-auto shrink-0 md:ml-0">{view ?? <LayoutSwitcher />}</div>
      </div>
      {slot ? createPortal(countLine, slot) : countLine}
    </div>
  );
}
