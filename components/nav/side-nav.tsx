"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownRight, ArrowUpRight, BarChart3, BookOpen, Briefcase, Building2, CalendarDays, ChevronDown, ChevronRight,
  Circle, CircleDollarSign, Cpu, Factory, FlaskConical, Globe, Hammer, Heart, Home, KeyRound, Landmark, Layers,
  LayoutGrid, Library, Lightbulb, Mail, Megaphone, MessagesSquare, Newspaper, Package, Palette, PanelLeft, PanelTop, PieChart, Plug,
  Search, Share2, Shapes, ShoppingBag, Sparkles, Swords, Target, Trash2, TrendingUp, Trophy, UserRound, Users, Wrench,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type SideLink = { href: string; label: string; active?: boolean; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void };
export type SideSection = { label?: string; links: SideLink[] };

/** Icons by destination, so every app's menu gets them without listing them in its config. */
const ICONS: Record<string, LucideIcon> = {
  "": Home, ads: Megaphone, agencies: Briefcase, apps: LayoutGrid, articles: Newspaper, best: Trophy, buckets: Layers,
  build: Hammer, categories: Shapes, charts: BarChart3, collections: Library, communities: MessagesSquare,
  companies: Building2, competitors: Swords, countries: Globe, designs: Palette, events: CalendarDays,
  favorites: Heart, founders: UserRound, funding: CircleDollarSign, ideas: Lightbulb, "idea-generator": Lightbulb,
  industries: Factory, investors: Landmark, keywords: KeyRound, markets: Globe, models: Cpu, "new-releases": Sparkles,
  news: Newspaper, newsletter: Mail, niches: Target, people: Users, "physical-products": Package, plugins: Plug,
  products: Package, ranks: Search, removed: Trash2, research: FlaskConical, resources: BookOpen, services: Wrench,
  "social-networks": Share2, stats: PieChart, store: ShoppingBag, tools: Wrench, "top-gainers": ArrowUpRight,
  "top-losers": ArrowDownRight, trending: TrendingUp, verticals: Layers,
};
const iconFor = (href: string) => ICONS[href.split(/[?#]/)[0]!.split("/")[1] ?? ""] ?? Circle;

/** The sidebar is a desktop layout; smaller screens keep the header and its menu. */
const WIDE = "(min-width: 1024px)";

type Layout = "sidebar" | "header";

// Nothing is kept in the browser: the lasting choice is on the account, set from Settings.
let saved: Layout | null = null;
/** What the edge tab was last clicked to, for this visit only. */
let override: boolean | null = null;
let watching = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const layoutOf = (user: { user_metadata?: Record<string, unknown> } | null | undefined): Layout =>
  user?.user_metadata?.nav_layout === "header" ? "header" : "sidebar";

/** Reads the signed-in account's choice; visitors get the sidebar. */
function watchAccount() {
  if (watching) return;
  watching = true;
  try {
    const supabase = createClient();
    const apply = (layout: Layout) => {
      if (layout === saved) return;
      saved = layout;
      notify();
    };
    supabase.auth.onAuthStateChange((event, session) => {
      // The stored session can be older than the account, so it only fills the gap until getUser answers.
      if (event !== "INITIAL_SESSION" || saved === null) apply(layoutOf(session?.user));
    });
    void supabase.auth.getUser().then(({ data }) => apply(layoutOf(data.user))).catch(() => {});
  } catch {
    // Accounts are not set up here: the sidebar stays the default.
  }
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(WIDE);
  listeners.add(listener);
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
  };
}

const wantsSidebar = () => override ?? saved !== "header";

// Only a change the person makes animates, not a page load.
const animate = () => document.documentElement.setAttribute("data-side-anim", "");

function toggleSideNav() {
  animate();
  override = !wantsSidebar();
  notify();
}

const EASE = "cubic-bezier(.22,1,.36,1)";
const LINE = "var(--card-border, rgba(127,127,127,.22))";
const MUTED = "var(--muted-foreground, var(--muted, #777))";
const HOVER = "var(--card-muted, rgba(127,127,127,.1))";
const PANEL = "var(--card, var(--background, #fff))";

/** Present in <head> while the sidebar is closed. An element, not an attribute, so hydration is unaffected. */
const CLOSED = "fynda-side-closed";

function markClosed(closed: boolean) {
  const marker = document.getElementById(CLOSED);
  if (!closed) marker?.remove();
  else if (!marker) document.head.appendChild(Object.assign(document.createElement("meta"), { id: CLOSED }));
}

const CSS = `
@media ${WIDE} {
  html:not(:has(#${CLOSED})) body { padding-left:16rem; }
  html:not(:has(#${CLOSED})) [data-side-hide] { display:none !important; }
}
.side-nav { position:fixed; top:0; bottom:0; left:0; z-index:54; display:flex; width:16rem; flex-direction:column; border-right:1px solid ${LINE}; background:${PANEL}; color:var(--foreground, inherit); transform:translateX(-100%); visibility:hidden; }
.side-nav[data-open] { transform:none; visibility:visible; box-shadow:6px 0 24px -18px rgba(0,0,0,.25); }
.side-nav-brand { display:flex; min-height:56px; flex-shrink:0; align-items:center; padding:0 18px; border-bottom:1px solid ${LINE}; }
.side-nav-scroll { min-height:0; flex:1; overflow-y:auto; overscroll-behavior:contain; padding:6px 10px 24px; scrollbar-width:thin; scrollbar-color:${LINE} transparent; }
.side-nav-heading { display:flex; width:100%; align-items:center; justify-content:space-between; margin-top:10px; padding:6px 10px; border:0; background:transparent; font-size:10.5px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:${MUTED}; cursor:pointer; }
.side-nav-heading:hover { color:var(--foreground, inherit); }
.side-nav-heading svg { transition:transform .25s ${EASE}; }
.side-nav-heading[aria-expanded="false"] svg { transform:rotate(-90deg); }
.side-nav-fold { display:grid; grid-template-rows:1fr; visibility:visible; transition:grid-template-rows .25s ${EASE}, visibility .25s; }
.side-nav-fold[data-closed] { grid-template-rows:0fr; visibility:hidden; }
.side-nav-fold > div { min-height:0; overflow:hidden; }
.side-nav-link { position:relative; display:flex; align-items:center; gap:10px; margin:1px 0; padding:5px 8px; border-radius:10px; font-size:13.5px; font-weight:500; text-decoration:none; color:inherit; transition:background .15s, color .15s; }
.side-nav-icon { display:grid; width:28px; height:28px; flex-shrink:0; place-items:center; border-radius:8px; color:${MUTED}; background:${HOVER}; transition:transform .2s ${EASE}, color .15s, background .15s; }
.side-nav-text { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.side-nav-link:hover { background:${HOVER}; }
.side-nav-link:hover .side-nav-icon { color:var(--foreground, inherit); transform:scale(1.08); }
.side-nav-link[aria-current="page"] { background:var(--accent-muted, ${HOVER}); color:var(--accent, inherit); font-weight:650; }
.side-nav-link[aria-current="page"] .side-nav-icon { background:var(--accent, #555); color:#fff; }
.side-nav-tab { position:fixed; top:50%; left:0; z-index:55; display:grid; width:18px; height:64px; place-items:center; padding:0; transform:translateY(-50%); border:1px solid ${LINE}; border-left:0; border-radius:0 12px 12px 0; background:${PANEL}; color:${MUTED}; box-shadow:3px 2px 12px -6px rgba(0,0,0,.3); cursor:pointer; }
.side-nav-tab:hover { width:24px; color:var(--foreground, inherit); }
.side-nav-tab[data-open] { left:16rem; }
.side-nav-tab svg { transition:transform .32s ${EASE}; }
.side-nav-tab[data-open] svg { transform:rotate(180deg); }
.side-nav-tip { position:absolute; top:50%; left:calc(100% + 10px); padding:6px 10px; border-radius:8px; background:var(--foreground, #111); color:var(--background, #fff); font-size:12px; font-weight:550; line-height:1.2; white-space:nowrap; pointer-events:none; opacity:0; visibility:hidden; transform:translate(-6px,-50%); transition:opacity .15s, transform .2s ${EASE}, visibility .15s; }
.side-nav-tip::before { content:""; position:absolute; top:50%; right:100%; margin-top:-5px; border:5px solid transparent; border-right-color:var(--foreground, #111); }
.side-nav-tab:hover .side-nav-tip, .side-nav-tab:focus-visible .side-nav-tip { opacity:1; visibility:visible; transform:translate(0,-50%); }
.side-nav-tab:focus-visible, .side-nav :focus-visible { outline:2px solid var(--ring, var(--accent, currentColor)); outline-offset:-2px; }
html[data-side-anim] body { transition:padding-left .32s ${EASE}; }
html[data-side-anim] .side-nav { transition:transform .32s ${EASE}, visibility 0s .32s; }
html[data-side-anim] .side-nav[data-open] { transition:transform .32s ${EASE}; }
html[data-side-anim] .side-nav-tab { transition:left .32s ${EASE}, width .15s, color .15s; }
html[data-side-anim] .side-nav[data-open] .side-nav-section { animation:side-nav-in .4s ${EASE} both; animation-delay:calc(80ms + var(--order) * 55ms); }
@keyframes side-nav-in { from { opacity:0; transform:translateX(-14px); } }
@media (prefers-reduced-motion: reduce) { .side-nav, .side-nav *, .side-nav-tab, .side-nav-tip, html[data-side-anim] body { transition:none !important; animation:none !important; } }
`;

/** The navigation as a sidebar, pulled out with the tab on the left edge. */
export function SideNav({ sections, brand }: { sections: SideSection[]; brand: ReactNode }) {
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
  const preference = useSyncExternalStore(subscribe, wantsSidebar, () => true);
  const open = wide && preference;
  const [folded, setFolded] = useState<string[]>([]);

  useEffect(watchAccount, []);
  useEffect(() => markClosed(!preference), [preference]);

  const label = open ? "Close sidebar" : "Open sidebar";

  return (
    <>
      <style>{CSS}</style>
      {wide
        ? createPortal(
            <>
              <aside className="side-nav" data-open={open || undefined}>
                <div className="side-nav-brand">{brand}</div>
                <nav className="side-nav-scroll" aria-label="Sidebar">
                  {sections.filter((section) => section.links.length).map((section, index) => {
                    const closed = Boolean(section.label && folded.includes(section.label));
                    return (
                      <div key={section.label ?? index} className="side-nav-section" style={{ "--order": index } as CSSProperties}>
                        {section.label ? (
                          <button
                            type="button"
                            className="side-nav-heading"
                            aria-expanded={!closed}
                            onClick={() => setFolded((all) => (closed ? all.filter((l) => l !== section.label) : [...all, section.label!]))}
                          >
                            {section.label}
                            <ChevronDown size={13} aria-hidden />
                          </button>
                        ) : null}
                        <div className="side-nav-fold" data-closed={closed || undefined}>
                          <div>
                            {section.links.map((link) => {
                              const Icon = iconFor(link.href);
                              return (
                                <Link key={`${link.href} ${link.label}`} href={link.href} onClick={link.onClick} aria-current={link.active ? "page" : undefined} className="side-nav-link">
                                  <span className="side-nav-icon"><Icon size={15} aria-hidden /></span>
                                  <span className="side-nav-text">{link.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </nav>
              </aside>
              <button type="button" className="side-nav-tab" data-open={open || undefined} onClick={toggleSideNav} aria-label={label} aria-expanded={open}>
                <ChevronRight size={15} aria-hidden />
                <span className="side-nav-tip" aria-hidden>{label}</span>
              </button>
            </>,
            document.body
          )
        : null}
    </>
  );
}

const SETTING_CSS = `
.nav-setting { display:grid; gap:10px; }
.nav-setting h3 { margin:0; font-size:15px; font-weight:650; }
.nav-setting p { margin:0; font-size:13px; line-height:1.6; color:${MUTED}; }
.nav-setting-options { display:flex; flex-wrap:wrap; gap:8px; }
.nav-setting-options button { display:flex; align-items:center; gap:8px; padding:9px 14px; border:1px solid ${LINE}; border-radius:10px; background:${PANEL}; color:inherit; font-size:13px; font-weight:550; cursor:pointer; }
.nav-setting-options button[aria-pressed="true"] { border-color:var(--accent, currentColor); background:var(--accent-muted, ${HOVER}); color:var(--accent, inherit); }
.nav-setting-options button:disabled { cursor:default; opacity:.6; }
`;

const CHOICES = [
  { layout: "sidebar", label: "Sidebar", Icon: PanelLeft },
  { layout: "header", label: "Header", Icon: PanelTop },
] as const;

/** Shows a choice just saved in Settings, over whatever the tab was last clicked to. */
function applyChoice(layout: Layout) {
  animate();
  saved = layout;
  override = null;
  notify();
}

/** The Settings control for where the menu sits. Saved to the account, not the browser. */
export function NavLayoutSetting() {
  const current = useSyncExternalStore(subscribe, () => saved, () => null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  useEffect(watchAccount, []);

  async function choose(layout: Layout) {
    setStatus("saving");
    const { error } = await createClient().auth.updateUser({ data: { nav_layout: layout } });
    if (error) return setStatus("error");
    applyChoice(layout);
    setStatus("saved");
  }

  return (
    <section className="nav-setting">
      <style>{SETTING_CSS}</style>
      <h3>Navigation</h3>
      <p>Where the menu sits on larger screens. Saved to your account.</p>
      <div className="nav-setting-options">
        {CHOICES.map(({ layout, label, Icon }) => (
          <button key={layout} type="button" aria-pressed={current === layout} disabled={current === null || status === "saving"} onClick={() => void choose(layout)}>
            <Icon size={16} aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <p role="status">{status === "saving" ? "Saving…" : status === "saved" ? "Saved." : status === "error" ? "Could not save. Try again." : ""}</p>
    </section>
  );
}
