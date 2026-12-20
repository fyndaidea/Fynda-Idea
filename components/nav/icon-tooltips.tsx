"use client";

import { useEffect } from "react";

const CONTROLS = "button, a[href], [role=button], [role=radio], [role=switch]";
const STYLE =
  "position:fixed;z-index:2400;pointer-events:none;white-space:nowrap;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:500;line-height:1.4;background:var(--foreground,#111);color:var(--background,#fff);box-shadow:0 4px 12px rgba(0,0,0,.18)";

/** Text that can be seen: screen-reader-only spans are a single pixel. */
function showsText(element: Element): boolean {
  return [...element.childNodes].some((node) => {
    if (node.nodeType === Node.TEXT_NODE) return Boolean(node.textContent?.trim()) && (element as HTMLElement).offsetWidth > 1;
    return node instanceof HTMLElement && node.offsetWidth > 1 && showsText(node);
  });
}

/**
 * A label for every button and link that shows only an icon, taken from its accessible name.
 * One listener for the whole page, so dialogs and later-loaded content are covered too.
 */
export function IconTooltips() {
  useEffect(() => {
    let target: HTMLElement | null = null;
    let tip: HTMLDivElement | null = null;
    let timer = 0;
    let title: string | null = null;
    let tabbing = false;

    const hide = () => {
      window.clearTimeout(timer);
      tip?.remove();
      tip = null;
      // The native title was set aside so that two labels never show at once.
      if (target && title !== null) target.setAttribute("title", title);
      target = null;
      title = null;
    };

    const show = (element: HTMLElement) => {
      if (element === target) return;
      hide();
      const label = element.dataset.tip || element.getAttribute("aria-label") || element.getAttribute("title") || (element.getAttribute("href") === "/" ? "Home" : null);
      // A whole card that is one link also has a name but no text of its own: it is not an icon.
      if (!label || element.offsetWidth > 96 || element.offsetHeight > 96 || showsText(element)) return;
      target = element;
      title = element.getAttribute("title");
      if (title !== null) element.removeAttribute("title");
      timer = window.setTimeout(() => {
        // Some buttons bring a tooltip of their own.
        if (!element.isConnected || document.querySelector("[role=tooltip]")) return;
        tip = document.createElement("div");
        tip.setAttribute("role", "tooltip");
        tip.style.cssText = STYLE;
        tip.textContent = label;
        document.body.appendChild(tip);
        const box = element.getBoundingClientRect();
        const size = tip.getBoundingClientRect();
        const below = box.bottom + 8;
        tip.style.top = `${below + size.height > window.innerHeight ? box.top - size.height - 8 : below}px`;
        tip.style.left = `${Math.max(8, Math.min(box.left + box.width / 2 - size.width / 2, window.innerWidth - size.width - 8))}px`;
      }, 150);
    };

    const controlOf = (node: EventTarget | null) => (node instanceof Element ? node.closest<HTMLElement>(CONTROLS) : null);
    const over = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const element = controlOf(event.target);
      if (element) show(element);
      else hide();
    };
    const focus = (event: FocusEvent) => {
      const element = controlOf(event.target);
      if (tabbing && element) show(element);
    };
    const key = (event: KeyboardEvent) => {
      tabbing = event.key === "Tab";
      if (event.key === "Escape") hide();
    };
    const press = () => {
      tabbing = false;
      // Keep the target, so the label does not come straight back under a resting pointer.
      window.clearTimeout(timer);
      tip?.remove();
      tip = null;
    };

    document.addEventListener("pointerover", over, true);
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("focusin", focus, true);
    document.addEventListener("focusout", hide, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("scroll", hide, true);
    return () => {
      hide();
      document.removeEventListener("pointerover", over, true);
      document.removeEventListener("pointerdown", press, true);
      document.removeEventListener("focusin", focus, true);
      document.removeEventListener("focusout", hide, true);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("scroll", hide, true);
    };
  }, []);
  return null;
}
