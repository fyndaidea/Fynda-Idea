"use client";

import { useEffect } from "react";

const CSS = `
.fx-menu { position:fixed; inset:auto; margin:0; box-sizing:border-box; max-height:min(320px, 60vh); overflow-y:auto; overscroll-behavior:contain; padding:6px; border:1px solid var(--card-border, rgba(127,127,127,.25)); border-radius:14px; background:var(--card, var(--background, #fff)); color:var(--foreground, #111); box-shadow:0 18px 40px -18px rgba(0,0,0,.35), 0 2px 8px -4px rgba(0,0,0,.15); font-size:13.5px; line-height:1.35; text-align:left; scrollbar-width:thin; z-index:1000; animation:fx-menu-in .16s cubic-bezier(.22,1,.36,1); }
.fx-menu:focus { outline:none; }
.fx-menu[data-above] { animation-name:fx-menu-up; }
.fx-group { padding:8px 10px 4px; font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; opacity:.55; }
.fx-option { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:8px 10px; border-radius:9px; cursor:pointer; overflow-wrap:anywhere; }
.fx-option[data-active] { background:var(--card-muted, rgba(127,127,127,.12)); }
.fx-option[aria-selected="true"] { background:var(--accent-muted, rgba(127,127,127,.16)); color:var(--accent, inherit); font-weight:650; }
.fx-option[aria-selected="true"]::after { content:"✓"; flex-shrink:0; }
.fx-option[aria-disabled="true"] { cursor:default; opacity:.45; }
@keyframes fx-menu-in { from { opacity:0; transform:translateY(-6px) scale(.98); } }
@keyframes fx-menu-up { from { opacity:0; transform:translateY(6px) scale(.98); } }
@media (prefers-reduced-motion: reduce) { .fx-menu { animation:none; } }
`;

const OPEN_KEYS = ["Enter", " ", "ArrowDown", "ArrowUp"];

/** Touch devices keep the system picker, which suits a finger better than a floating list. */
const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

const asSelect = (target: EventTarget | null) =>
  target instanceof HTMLSelectElement && !target.multiple && target.size <= 1 && !target.disabled && !isTouch() ? target : null;

/** Opens our own menu for a select and returns how to close it. */
function openMenu(select: HTMLSelectElement, onClose: () => void) {
  const menu = document.createElement("div");
  menu.className = "fx-menu";
  menu.setAttribute("role", "listbox");
  menu.setAttribute("popover", "manual");
  menu.tabIndex = -1;
  const name = select.getAttribute("aria-label") ?? select.labels?.[0]?.textContent?.trim();
  if (name) menu.setAttribute("aria-label", name);

  const items: HTMLDivElement[] = [];
  let group: Element | null = null;
  [...select.options].forEach((option, index) => {
    const parent = option.parentElement instanceof HTMLOptGroupElement ? option.parentElement : null;
    if (parent && parent !== group) {
      const heading = menu.appendChild(document.createElement("div"));
      heading.className = "fx-group";
      heading.textContent = parent.label;
    }
    group = parent;
    if (option.hidden) return;
    const item = menu.appendChild(document.createElement("div"));
    item.className = "fx-option";
    item.id = `fx-option-${index}`;
    item.dataset.index = String(index);
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", String(index === select.selectedIndex));
    if (option.disabled || parent?.disabled) item.setAttribute("aria-disabled", "true");
    item.textContent = option.label;
    items.push(item);
  });
  const enabled = items.filter((item) => !item.hasAttribute("aria-disabled"));

  let active: HTMLDivElement | undefined;
  const highlight = (item?: HTMLDivElement) => {
    if (!item) return;
    active?.removeAttribute("data-active");
    active = item;
    item.setAttribute("data-active", "");
    menu.setAttribute("aria-activedescendant", item.id);
    item.scrollIntoView({ block: "nearest" });
  };

  const close = (refocus = true) => {
    document.removeEventListener("mousedown", outside, true);
    document.removeEventListener("scroll", scrolled, true);
    window.removeEventListener("resize", dismiss);
    menu.remove();
    if (refocus && select.isConnected) select.focus({ preventScroll: true });
    onClose();
  };
  const dismiss = () => close(false);
  const outside = (event: Event) => {
    if (menu.contains(event.target as Node)) return;
    // A second click on the select only closes the menu.
    if (event.target === select) event.preventDefault();
    event.stopPropagation();
    close(event.target === select);
  };
  const scrolled = (event: Event) => {
    if (!menu.contains(event.target as Node)) dismiss();
  };

  const pick = (item?: HTMLDivElement) => {
    if (!item || item.hasAttribute("aria-disabled")) return;
    const index = Number(item.dataset.index);
    const changed = index !== select.selectedIndex;
    close();
    if (!changed || !select.isConnected) return;
    select.selectedIndex = index;
    // What a native pick would fire, so forms and React handlers behave as before.
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
  };

  let typed = "";
  let typedAt = 0;
  menu.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Tab") return close();
    event.preventDefault();
    const at = active ? enabled.indexOf(active) : -1;
    if (event.key === "Escape") close();
    else if (event.key === "Enter" || event.key === " ") pick(active);
    else if (event.key === "ArrowDown") highlight(enabled[Math.min(at + 1, enabled.length - 1)]);
    else if (event.key === "ArrowUp") highlight(enabled[Math.max(at - 1, 0)]);
    else if (event.key === "Home") highlight(enabled[0]);
    else if (event.key === "End") highlight(enabled[enabled.length - 1]);
    else if (event.key.length === 1) {
      typed = event.timeStamp - typedAt > 600 ? event.key : typed + event.key;
      typedAt = event.timeStamp;
      highlight(enabled.find((item) => item.textContent?.toLowerCase().startsWith(typed.toLowerCase())));
    }
  });
  // Kept to the menu, so whatever holds the select does not treat a pick as an outside click.
  for (const type of ["mousedown", "pointerdown", "click"]) {
    menu.addEventListener(type, (event) => {
      event.stopPropagation();
      event.preventDefault();
      if (type !== "click") return;
      pick((event.target as Element).closest<HTMLDivElement>(".fx-option") ?? undefined);
    });
  }
  menu.addEventListener("mousemove", (event) => {
    const item = (event.target as Element).closest<HTMLDivElement>(".fx-option");
    if (item && item !== active && !item.hasAttribute("aria-disabled")) highlight(item);
  });

  // Inside a dialog the menu has to stay inside it, or the dialog would block it.
  (select.closest("dialog, [role=dialog]") ?? document.body).appendChild(menu);
  menu.showPopover?.(); // The top layer, above any dialog or sticky bar.

  const box = select.getBoundingClientRect();
  menu.style.minWidth = `${box.width}px`;
  menu.style.maxWidth = `${Math.min(360, window.innerWidth - 16)}px`;
  const height = menu.offsetHeight;
  const above = box.bottom + height + 14 > window.innerHeight && box.top > window.innerHeight - box.bottom;
  if (above) menu.setAttribute("data-above", "");
  menu.style.top = `${above ? Math.max(8, box.top - height - 6) : box.bottom + 6}px`;
  menu.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - menu.offsetWidth - 8))}px`;

  menu.focus({ preventScroll: true });
  highlight(enabled.find((item) => item.getAttribute("aria-selected") === "true") ?? enabled[0]);

  document.addEventListener("mousedown", outside, true);
  document.addEventListener("scroll", scrolled, true);
  window.addEventListener("resize", dismiss);
  return dismiss;
}

/** Gives every dropdown on the site the same menu, in place of the system one. */
export function CustomSelects() {
  useEffect(() => {
    let closeOpen: (() => void) | null = null;
    const open = (select: HTMLSelectElement) => {
      closeOpen?.();
      select.focus({ preventScroll: true });
      closeOpen = openMenu(select, () => (closeOpen = null));
    };
    const onMouseDown = (event: MouseEvent) => {
      const select = asSelect(event.target);
      if (!select || event.button !== 0 || event.defaultPrevented) return;
      event.preventDefault();
      open(select);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const select = asSelect(event.target);
      if (!select || !OPEN_KEYS.includes(event.key) || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      open(select);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      closeOpen?.();
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return <style>{CSS}</style>;
}
