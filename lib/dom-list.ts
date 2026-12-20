import { useEffect, useState, type RefObject } from "react";

/** Toolbar behaviour for pages that only render their list: works on the cards or table rows on screen. */
export const NAME_SORTS = [
  { id: "default", label: "Recommended" },
  { id: "name", label: "Name (A–Z)" },
  { id: "name_desc", label: "Name (Z–A)" },
] as const;

export const LETTER_GROUPS = ["A–F", "G–L", "M–R", "S–Z", "0–9"] as const;

export function inLetterGroup(name: string, group: string) {
  if (!group) return true;
  const first = name.trim().charAt(0).toUpperCase();
  const [from, to] = group.split("–");
  return first >= from && first <= to;
}

/** The list a toolbar controls: a marked one, else the table, else the biggest card grid. */
function findList(toolbar: HTMLElement): HTMLElement | null {
  const scope = toolbar.closest<HTMLElement>("main, [role=dialog]") ?? document.querySelector<HTMLElement>("[data-site-scroll]") ?? document.body;
  const marked = scope.querySelector<HTMLElement>("[data-list]");
  if (marked) return marked;
  const grids = [...scope.querySelectorAll<HTMLElement>('[class*="grid-cols"]')].filter((el) => !toolbar.contains(el) && el.children.length > 1);
  const found = scope.querySelector<HTMLElement>("table tbody") ?? grids.sort((a, b) => b.children.length - a.children.length)[0] ?? null;
  found?.setAttribute("data-list", "");
  return found;
}

export function useDomList(
  toolbar: RefObject<HTMLElement | null>,
  { sort, matches }: { sort: string | null; matches: (name: string, text: string) => boolean }
) {
  const [, setChanges] = useState(0);
  const [state, setState] = useState<{ shown: number; total: number; table: boolean }>({ shown: 0, total: 0, table: false });

  // Lists that load or change after the toolbar are picked up too.
  useEffect(() => {
    let timer: number | undefined;
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setChanges((n) => n + 1), 100);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const list = toolbar.current ? findList(toolbar.current) : null;
    if (!list) {
      setState((old) => (old.total ? { shown: 0, total: 0, table: false } : old));
      return;
    }
    const table = list.tagName === "TBODY";
    // A list laid out as rows starts on the List button, not Cards.
    const rows = table || !list.classList.contains("grid");
    if (table) list.closest("table")?.setAttribute("data-table", "");
    const items = [...list.children] as HTMLElement[];
    const name = (item: HTMLElement) => (item.querySelector("h2, h3, h4, a") ?? item).textContent?.trim() ?? "";

    let shown = 0;
    for (const item of items) {
      const match = matches(name(item), (item.textContent ?? "").toLowerCase());
      item.toggleAttribute("data-filtered", !match);
      if (match && item.style.display !== "none") shown += 1;
    }

    if (sort !== null) {
      for (const [index, item] of items.entries()) item.dataset.order ??= String(index);
      const sorted = [...items].sort((a, b) =>
        sort === "default" ? Number(a.dataset.order) - Number(b.dataset.order) : name(a).localeCompare(name(b)) * (sort === "name" ? 1 : -1)
      );
      if (sorted.some((item, index) => item !== items[index])) list.append(...sorted);
    }

    const total = items.length;
    setState((old) => (old.shown === shown && old.total === total && old.table === rows ? old : { shown, total, table: rows }));
  });

  return state;
}
