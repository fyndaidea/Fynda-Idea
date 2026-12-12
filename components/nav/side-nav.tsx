"use client";

import Link from "next/link";
import { useSyncExternalStore, useEffect, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PanelLeft, PanelTop } from "lucide-react";

export type SideLink = { href: string; label: string; active?: boolean; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void };
export type SideSection = { label?: string; links: SideLink[] };

const KEY = "fynda-nav-layout";
const CHANGED = "fynda-nav-layout-changed";
/** The sidebar is a desktop layout; smaller screens keep the header and its menu. */
const WIDE = "(min-width: 1024px)";

// Kept here too, so the switch still works when storage is blocked.
let chosen: boolean | null = null;

function read() {
  if (chosen === null) {
    try {
      chosen = window.localStorage.getItem(KEY) === "side";
    } catch {
      chosen = false;
    }
  }
  return chosen && window.matchMedia(WIDE).matches;
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(WIDE);
  const stored = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    chosen = event.newValue === "side";
    listener();
  };
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", stored);
  media.addEventListener("change", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", stored);
    media.removeEventListener("change", listener);
  };
}

/** Whether the navigation is showing as a sidebar. The server always renders the header. */
export function useSideNav() {
  return useSyncExternalStore(subscribe, read, () => false);
}

function setSideNav(side: boolean) {
  chosen = side;
  try {
    window.localStorage.setItem(KEY, side ? "side" : "top");
  } catch {
    // Storage is blocked: the choice lasts until the page is reloaded.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The button beside search that moves the navigation between the header and a sidebar. */
export function NavLayoutToggle() {
  const side = useSideNav();
  const label = side ? "Move navigation to the header" : "Move navigation to a sidebar";
  const Icon = side ? PanelTop : PanelLeft;
  return (
    <button
      type="button"
      onClick={() => setSideNav(!side)}
      aria-label={label}
      aria-pressed={side}
      title={label}
      className="side-nav-toggle"
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}

const CSS = `
.side-nav-toggle { display:none; width:36px; height:36px; flex-shrink:0; align-items:center; justify-content:center; border-radius:8px; border:1px solid var(--card-border, rgba(127,127,127,.25)); color:var(--muted-foreground, var(--muted, inherit)); background:transparent; cursor:pointer; }
.side-nav-toggle:hover { color:var(--foreground, inherit); background:var(--card-muted, rgba(127,127,127,.1)); }
@media ${WIDE} { .side-nav-toggle { display:inline-flex; } }
html[data-side-nav] body { padding-left:15rem; }
html[data-side-nav] [data-side-hide] { display:none !important; }
.side-nav { position:fixed; top:0; bottom:0; left:0; z-index:40; display:flex; width:15rem; flex-direction:column; gap:4px; overflow-y:auto; border-right:1px solid var(--card-border, rgba(127,127,127,.25)); background:var(--card, var(--background, #fff)); color:var(--foreground, inherit); padding:12px 10px 20px; }
.side-nav-brand { display:flex; min-height:36px; align-items:center; padding:0 8px 8px; }
.side-nav-label { margin:14px 0 4px; padding:0 10px; font-size:11px; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:var(--muted-foreground, var(--muted, #777)); }
.side-nav-link { display:block; border-radius:8px; padding:7px 10px; font-size:13.5px; font-weight:500; text-decoration:none; color:inherit; }
.side-nav-link:hover { background:var(--card-muted, rgba(127,127,127,.1)); }
.side-nav-link[aria-current="page"] { background:var(--accent-muted, var(--card-muted, rgba(127,127,127,.16))); color:var(--accent, inherit); font-weight:600; }
`;

/** The navigation as a sidebar. Renders nothing while the header layout is chosen. */
export function SideNav({ sections, brand }: { sections: SideSection[]; brand: ReactNode }) {
  const side = useSideNav();

  useEffect(() => {
    if (!side) return;
    document.documentElement.setAttribute("data-side-nav", "");
    return () => document.documentElement.removeAttribute("data-side-nav");
  }, [side]);

  return (
    <>
      <style>{CSS}</style>
      {side
        ? createPortal(
            <aside className="side-nav">
              <div className="side-nav-brand">{brand}</div>
              <nav aria-label="Primary">
                {sections.filter((section) => section.links.length).map((section, index) => (
                  <div key={section.label ?? index}>
                    {section.label ? <p className="side-nav-label">{section.label}</p> : null}
                    {section.links.map((link) => (
                      <Link key={`${link.href} ${link.label}`} href={link.href} onClick={link.onClick} aria-current={link.active ? "page" : undefined} className="side-nav-link">
                        {link.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </nav>
            </aside>,
            document.body
          )
        : null}
    </>
  );
}
