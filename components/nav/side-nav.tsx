"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowDownRight, ArrowUpRight, BarChart3, BookOpen, Bookmark, Briefcase, Building2, CalendarDays, Circle, CircleDollarSign, Cpu, Factory, FlaskConical, Globe, Hammer, Heart, Home, KeyRound, Landmark, Layers, LayoutDashboard, LayoutGrid, Library, Lightbulb, Mail, Megaphone, MessagesSquare, Newspaper, Package, Palette, PanelLeft, PanelTop, PieChart, Plug, Search, Share2, Shapes, ShoppingBag, Sparkles, Star, Swords, Target, Trash2, TrendingUp, Trophy, UserRound, Users, Wrench, type LucideIcon, Store } from "lucide-react";
import { IconTooltips } from "@/components/nav/icon-tooltips";
import { createClient } from "@/lib/supabase/client";

export type SideLink = { href: string; label: string; description?: string; active?: boolean; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void };
export type SideSection = { label?: string; links: SideLink[] };

/** Icons by destination, so every app's menu gets them without listing them in its config. */
const ICONS: Record<string, LucideIcon> = {
  vault: Briefcase,
  "": Home, ads: Megaphone, agencies: Briefcase, apps: LayoutGrid, articles: Newspaper, best: Trophy, buckets: Layers,
  build: Hammer, dashboard: LayoutDashboard, categories: Shapes, charts: BarChart3, collections: Library, communities: MessagesSquare,
  companies: Building2, competitors: Swords, countries: Globe, designs: Palette, events: CalendarDays,
  favorites: Heart, featured: Star, founders: UserRound, funding: CircleDollarSign, ideas: Lightbulb, "idea-generator": Lightbulb, "saved-searches": Bookmark,
  industries: Factory, investors: Landmark, keywords: KeyRound, markets: Globe, models: Cpu, "new-releases": Sparkles,
  news: Newspaper, newsletter: Mail, niches: Target, people: Users, "physical-products": Package, plugins: Plug,
  products: Package, ranks: Search, removed: Trash2, research: FlaskConical, resources: BookOpen, services: Wrench,
  "social-networks": Share2, stats: PieChart, store: ShoppingBag, tools: Wrench, "top-gainers": ArrowUpRight,
  "top-losers": ArrowDownRight, trending: TrendingUp, verticals: Layers,
};
const segmentOf = (href: string) => href.split(/[?#]/)[0]!.split("/")[1] ?? "";
const iconFor = (href: string) => ICONS[segmentOf(href)] ?? Circle;

/** What the hover callout says for a link that brings no description of its own. */
const DETAILS: Record<string, string> = {
  vault: "Plan and track your own projects",
  "": "The home page", agencies: "Teams you can hire", apps: "Browse the app directory", articles: "Guides and explainers",
  best: "The top picks in each area", buckets: "Your private lists", build: "Ideas worth building", categories: "Browse by category",
  charts: "Rankings at a glance", collections: "Lists to start from", communities: "Places where people gather", companies: "Who is behind the products",
  competitors: "Compare the alternatives", countries: "Browse by country", dashboard: "Your saved items and settings", designs: "Design inspiration",
  events: "Upcoming events", favorites: "What you have saved", featured: "Picked by our team", founders: "The people behind the products",
  funding: "Latest funding rounds", ideas: "Ideas worth building", "idea-generator": "Come up with something new", "saved-searches": "Your saved queries and results", industries: "Industry by industry",
  investors: "Funds and angels", keywords: "What people search for", markets: "The big picture", models: "Compare foundation models",
  "new-releases": "Just launched", news: "Latest headlines", newsletter: "Updates by email", niches: "Narrow, specific needs",
  people: "Influencers and operators", "physical-products": "Hardware and devices", plugins: "Extensions and add-ons", products: "Browse the products",
  ranks: "Where things rank", removed: "No longer listed", research: "Papers and reports", resources: "Handy references",
  services: "Help you can hire", "social-networks": "Networks worth following", stats: "The numbers", store: "Digital products to buy",
  tools: "Software products", "top-gainers": "Rising fastest", "top-losers": "Falling fastest", trending: "Popular right now",
  verticals: "Industry by industry",
};

/** The sidebar is a desktop layout; smaller screens keep the header and its menu. */
const WIDE = "(min-width: 1024px)";

type Layout = "sidebar" | "header";

// Nothing is kept in the browser: the lasting choice is on the account, set from Settings.
let saved: Layout | null = null;
let savedCollapsed = true;
/** What the collapse button was last clicked to, which outranks an account that has not caught up. */
let collapsedNow: boolean | null = null;
let watching = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

type User = { user_metadata?: Record<string, unknown> } | null | undefined;
type Choice = { layout: Layout; collapsed: boolean };

const choiceOf = (user: User): Choice => ({
  layout: user?.user_metadata?.nav_layout === "header" ? "header" : "sidebar",
  collapsed: user?.user_metadata?.nav_panel_open !== true,
});

/** Reads the signed-in account's choice; visitors get the rail with the panel closed. */
function watchAccount() {
  if (watching) return;
  watching = true;
  try {
    const supabase = createClient();
    const apply = ({ layout, collapsed }: Choice) => {
      if (layout === saved && collapsed === savedCollapsed) return;
      saved = layout;
      savedCollapsed = collapsed;
      notify();
    };
    supabase.auth.onAuthStateChange((event, session) => {
      // The stored session can be older than the account, so it only fills the gap until getUser answers.
      if (event !== "INITIAL_SESSION" || saved === null) apply(choiceOf(session?.user));
    });
    void supabase.auth.getUser().then(({ data }) => apply(choiceOf(data.user))).catch(() => {});
  } catch {
    // Accounts are not set up here: the closed panel stays the default.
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

const wantsSidebar = () => saved !== "header";
const isCollapsed = () => collapsedNow ?? savedCollapsed;
const closedByDefault = () => true;

// Only a change the person makes animates, not a page load.
const animate = () => document.documentElement.setAttribute("data-side-anim", "");

function setCollapsed(collapsed: boolean) {
  if (collapsed === isCollapsed()) return;
  animate();
  collapsedNow = collapsed;
  notify();
  // Kept on the account when signed in; a visitor's choice lasts for the visit.
  try {
    void createClient().auth.updateUser({ data: { nav_panel_open: !collapsed } }).catch(() => {});
  } catch {
    // Accounts are not set up here.
  }
}

const EASE = "cubic-bezier(.22,1,.36,1)";
const LINE = "var(--card-border, rgba(127,127,127,.22))";
const MUTED = "var(--muted-foreground, var(--muted, #777))";
const HOVER = "var(--card-muted, rgba(127,127,127,.1))";
const PANEL = "var(--card, var(--background, #fff))";

/** Markers in <head>. Elements, not attributes, so hydration is unaffected. */
const HEADER = "fynda-side-header";
const PANEL_OPEN = "fynda-side-panel";
const RAIL_WIDTH = "4.75rem";
const PANEL_WIDTH = RAIL_WIDTH;
const OPEN_WIDTH = `calc(${RAIL_WIDTH} + ${PANEL_WIDTH})`;

function mark(id: string, on: boolean) {
  const marker = document.getElementById(id);
  if (!on) marker?.remove();
  else if (!marker) document.head.appendChild(Object.assign(document.createElement("meta"), { id }));
}

const CSS = `
@media ${WIDE} {
  html:not(:has(#${HEADER})) body { padding-left:${RAIL_WIDTH}; }
  html:has(#${PANEL_OPEN}):not(:has(#${HEADER})) body { padding-left:${OPEN_WIDTH}; }
  html:not(:has(#${HEADER})) :is([data-side-hide], [data-side-title]) { display:none !important; }
  html:not(:has(#${HEADER})) [data-side-flat] { border-bottom:0 !important; padding-bottom:0 !important; }
}
.side-nav-title { order:-1; min-width:0; margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:18px; font-weight:700; letter-spacing:-.02em; }
.side-nav { position:fixed; top:0; bottom:0; left:0; z-index:54; display:flex; width:${RAIL_WIDTH}; overflow:hidden; border-right:1px solid ${LINE}; background:${PANEL}; color:var(--foreground, inherit); transform:translateX(-100%); visibility:hidden; }
.side-nav[data-open] { transform:none; visibility:visible; box-shadow:6px 0 24px -18px rgba(0,0,0,.25); }
.side-nav[data-panel] { width:${OPEN_WIDTH}; }
.side-nav-rail { display:flex; width:${RAIL_WIDTH}; flex-shrink:0; flex-direction:column; align-items:center; gap:4px; overflow-y:auto; scrollbar-width:none; padding:12px 0; background:${HOVER}; }
.side-nav:not([data-panel]) .side-nav-rail { width:calc(${RAIL_WIDTH} - 1px); }
.side-nav-section-button { display:flex; width:4rem; flex-shrink:0; flex-direction:column; align-items:center; gap:4px; padding:8px 0; border:0; border-radius:12px; background:transparent; color:${MUTED}; font-size:10px; font-weight:600; line-height:1.2; cursor:pointer; }
.side-nav-section-button span { max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.side-nav-direct { text-align:center; text-decoration:none; }
.side-nav-direct span { white-space:normal; }
.side-nav-section-button:hover { color:var(--foreground, inherit); background:${PANEL}; }
.side-nav-section-button[data-current] { color:var(--accent, inherit); }
.side-nav-section-button.side-nav-direct[data-current] { background:${PANEL}; box-shadow:0 1px 4px rgba(0,0,0,.08); }
/* Open only shows whose links the panel lists; red is kept for the section holding the current page. */
.side-nav-section-button[aria-expanded="true"] { background:${PANEL}; color:var(--foreground, inherit); box-shadow:0 1px 4px rgba(0,0,0,.08); }
.side-nav-section-button[aria-expanded="true"][data-current] { color:var(--accent, inherit); }
.side-nav-panel { display:flex; width:${PANEL_WIDTH}; min-width:0; flex-shrink:0; flex-direction:column; align-items:center; border-left:1px solid ${LINE}; background:${HOVER}; }
.side-nav:not([data-panel]) .side-nav-panel { display:none; }
.side-nav-mark { display:flex; min-height:44px; flex-shrink:0; align-items:center; justify-content:center; margin-bottom:6px; }
.side-nav-mark span:not(:has(svg, img)) { display:none; }
.side-nav-line { display:flex; width:4rem; height:22px; flex-shrink:0; align-items:center; justify-content:center; margin-top:auto; padding:0; border:0; border-radius:8px; background:transparent; cursor:pointer; }
.side-nav-line span { width:28px; height:3px; border-radius:99px; background:${LINE}; transition:width .2s ${EASE}, background .15s; }
.side-nav-line:hover span { width:40px; background:${MUTED}; }
.side-nav-scroll { width:100%; min-height:0; flex:1; overflow-y:auto; overscroll-behavior:contain; padding:12px 0 24px; scrollbar-width:none; }
.side-nav-section:not([hidden]) { display:flex; flex-direction:column; align-items:center; gap:4px; }
.side-nav-link { display:flex; width:4rem; flex-shrink:0; flex-direction:column; align-items:center; gap:4px; padding:8px 2px; border-radius:12px; color:${MUTED}; font-size:10px; font-weight:600; line-height:1.2; text-align:center; text-decoration:none; transition:background .15s, color .15s; }
.side-nav-text { max-width:100%; overflow:hidden; overflow-wrap:break-word; }
.side-nav-link:hover { color:var(--foreground, inherit); background:${PANEL}; }
.side-nav-link[aria-current="page"] { background:${PANEL}; color:var(--accent, inherit); box-shadow:0 1px 4px rgba(0,0,0,.08); }
.side-nav-tip { position:fixed; left:calc(${OPEN_WIDTH} + 8px); z-index:56; display:flex; width:15rem; gap:10px; padding:12px; transform:translateY(-50%); border:1px solid ${LINE}; border-radius:12px; background:${PANEL}; color:var(--foreground, #111); box-shadow:0 10px 30px -12px rgba(0,0,0,.28); text-align:left; pointer-events:none; animation:side-nav-tip-in .16s ${EASE} .12s both; }
.side-nav-tip[data-rail] { left:calc(${RAIL_WIDTH} + 8px); }
.side-nav-tip[data-rail] .side-nav-tip-text { max-width:11rem; }
.side-nav-tip .side-nav-icon { display:grid; width:28px; height:28px; flex-shrink:0; place-items:center; border-radius:8px; }
.side-nav-tip::before { content:""; position:absolute; top:calc(50% + var(--arrow, 0px)); left:-6px; width:10px; height:10px; margin-top:-5px; transform:rotate(45deg); border-bottom:1px solid ${LINE}; border-left:1px solid ${LINE}; background:${PANEL}; }
.side-nav-tip .side-nav-icon { color:var(--accent, inherit); background:var(--accent-muted, ${HOVER}); }
.side-nav-tip-title { display:block; font-size:13px; font-weight:650; line-height:1.3; }
.side-nav-tip-text { display:block; margin-top:2px; font-size:12px; line-height:1.45; color:${MUTED}; }
@keyframes side-nav-tip-in { from { opacity:0; margin-left:-6px; } }
.side-nav :focus-visible { outline:2px solid var(--ring, var(--accent, currentColor)); outline-offset:-2px; }
html[data-side-anim] body { transition:padding-left .32s ${EASE}; }
html[data-side-anim] .side-nav { transition:transform .32s ${EASE}, width .32s ${EASE}, visibility 0s .32s; }
html[data-side-anim] .side-nav[data-open] { transition:transform .32s ${EASE}, width .32s ${EASE}; }
html[data-side-anim] .side-nav[data-panel] .side-nav-section { animation:side-nav-in .3s ${EASE} both; }
@keyframes side-nav-in { from { opacity:0; transform:translateX(-14px); } }
@media (prefers-reduced-motion: reduce) { .side-nav, .side-nav *, .side-nav-tip, html[data-side-anim] body { transition:none !important; animation:none !important; } }
`;

/** Pages that keep their own heading: home, the dashboard masthead, the store front and Build. */
const KEEPS_HEADING = ["/", "/dashboard", "/store", "/build"];

/** Hides the heading of a page the sidebar links to, with its subline and rule, and returns what it said. */
function liftHeading(): string | null {
  const here = location.pathname.replace(/(.)\/$/, "$1");
  const links = [...document.querySelectorAll<HTMLAnchorElement>(".side-nav-link, .side-nav-direct")];
  if (KEEPS_HEADING.includes(here) || !links.some((link) => link.pathname === here)) return null;
  const main = document.querySelector("main");
  const heading = main?.querySelector("h1");
  if (!main || !heading?.parentElement) return null;

  const hide = (element: Element) => element.setAttribute("data-side-title", "");
  hide(heading);
  for (let p = heading.previousElementSibling; p?.tagName === "P"; p = p.previousElementSibling) hide(p);
  for (let p = heading.nextElementSibling; p?.tagName === "P"; p = p.nextElementSibling) hide(p);

  // The heading's own wrappers go too once they hold nothing else; anything left loses its rule.
  let block: HTMLElement | null = heading.parentElement;
  for (let depth = 0; depth < 2 && block && block !== main; depth++, block = block.parentElement) {
    if ([...block.children].every((child) => child.hasAttribute("data-side-title"))) hide(block);
    if (parseFloat(getComputedStyle(block).borderBottomWidth)) block.setAttribute("data-side-flat", "");
  }
  return heading.textContent?.trim() || null;
}

/** The title to show in the header bar, kept current as pages load and change. */
function useHeaderTitle(wide: boolean) {
  const pathname = usePathname();
  const [header, setHeader] = useState<{ title: string; bar: Element } | null>(null);

  useEffect(() => {
    if (!wide) return;
    let frame = 0;
    const lift = () => {
      const title = liftHeading();
      const bar = document.querySelector("header [data-side-hide]")?.parentElement;
      setHeader((last) => (!title || !bar ? null : last?.title === title && last.bar === bar ? last : { title, bar }));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(lift);
    };
    schedule();
    // Pages that stream in or load on the client get their heading after this runs.
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      for (const name of ["data-side-title", "data-side-flat"]) {
        document.querySelectorAll(`[${name}]`).forEach((element) => element.removeAttribute(name));
      }
    };
  }, [wide, pathname]);

  return header;
}

/** A callout follows focus only while someone is tabbing, not when a closing dialog hands focus back. */
let tabbing = false;
function watchTabbing() {
  const key = (event: KeyboardEvent) => (tabbing = event.key === "Tab");
  const pointer = () => (tabbing = false);
  document.addEventListener("keydown", key, true);
  document.addEventListener("pointerdown", pointer, true);
  return () => {
    document.removeEventListener("keydown", key, true);
    document.removeEventListener("pointerdown", pointer, true);
  };
}

type Tip = { label: string; detail?: string; Icon: LucideIcon; top: number; arrow: number; rail?: boolean };

/** Rail icons for the usual section names; any other section borrows its first link's icon. */
const SECTION_ICONS: Record<string, LucideIcon> = { Products: Package, Ecosystem: Building2, Explore: Shapes, Learn: BookOpen, Solutions: Wrench, Money: CircleDollarSign, Care: Heart, Formats: Layers, People: Users, Channels: Megaphone, Companies: Briefcase, Businesses: Store };

/** The navigation as a rail of sections whose panel opens on request. Settings can move it to the header. */
export function SideNav({ sections, brand }: { sections: SideSection[]; brand: ReactNode }) {
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
  const preference = useSyncExternalStore(subscribe, wantsSidebar, () => true);
  const collapsed = useSyncExternalStore(subscribe, isCollapsed, closedByDefault);
  const open = wide && preference;
  // The section picked on the rail; until then the panel shows the one holding the current page.
  const pathname = usePathname();
  const router = useRouter();
  const [pick, setPick] = useState<{ path: string; index: number } | null>(null);
  // The highlight follows the click: a link's own `active` only changes once the next page has loaded.
  const [going, setGoing] = useState<{ from: string; href: string } | null>(null);
  if (going && going.from !== pathname) setGoing(null);
  const isActive = (link: SideLink) => (going?.from === pathname ? link.href === going.href : Boolean(link.active));
  const go = (href: string) => setGoing({ from: pathname, href });
  // Buckets has its own button in the header, so the sidebar leaves it out.
  const listed = sections.map((section) => ({ ...section, links: section.links.filter((link) => !/^\/buckets\b|[?&]section=buckets\b/.test(link.href)) }));
  // "More" is not a section: its links sit on the rail themselves.
  const groups = listed.filter((section) => section.links.length && section.label !== "More");
  const more = listed.find((section) => section.label === "More")?.links ?? [];
  // Every app gets a Home at the top of the rail, whether or not its own menu lists one.
  const hasHome = sections.some((section) => section.links.some((link) => link.href === "/"));
  const direct = hasHome ? more : [{ href: "/", label: "Home", active: pathname === "/" }, ...more];
  const home = direct.filter((link) => link.href === "/");
  const rest = direct.filter((link) => link.href !== "/");
  const current = groups.findIndex((section) => section.links.some(isActive));
  // A pick is for the page it was made on, so the panel follows the next page.
  const onRail = current < 0 && direct.some(isActive);
  const shown = pick?.path === pathname && pick.index < groups.length ? pick.index : onRail ? -1 : Math.max(0, current);
  const panel = !collapsed && shown >= 0;
  // The callout for the item under the pointer or holding focus.
  const [tip, setTip] = useState<Tip | null>(null);

  const header = useHeaderTitle(wide);

  useEffect(watchAccount, []);
  useEffect(watchTabbing, []);
  useEffect(() => mark(HEADER, !preference), [preference]);
  useEffect(() => mark(PANEL_OPEN, panel), [panel]);

  const hideTip = () => setTip(null);
  const showTip = (content: Omit<Tip, "top" | "arrow">) => (event: { currentTarget: Element }) => {
    const box = event.currentTarget.getBoundingClientRect();
    const middle = box.top + box.height / 2;
    // Kept on screen at either end of the list; the arrow still points at the item.
    const top = Math.min(Math.max(middle, 48), window.innerHeight - 48);
    setTip({ ...content, top, arrow: middle - top });
  };
  const tipProps = (content: Omit<Tip, "top" | "arrow">) => ({ onPointerEnter: showTip(content), onPointerLeave: hideTip, onFocus: (event: { currentTarget: Element }) => {
      if (tabbing) showTip(content)(event);
    }, onBlur: hideTip });

  const renderDirect = (link: SideLink) => {
    const Icon = iconFor(link.href);
    return (
      <Link
        key={`${link.href} ${link.label}`}
        href={link.href}
        onClick={(event) => {
          hideTip();
          link.onClick?.(event);
          // A page without a sub menu closes the open panel straight away, not once the page has loaded.
          if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            go(link.href);
            setPick({ path: pathname, index: -1 });
          }
        }}
        aria-current={isActive(link) ? "page" : undefined}
        data-current={isActive(link) || undefined}
        className="side-nav-section-button side-nav-direct"
        {...tipProps({ label: link.label, detail: link.description ?? DETAILS[segmentOf(link.href)], Icon, rail: true })}
      >
        <Icon size={17} aria-hidden />
        <span>{link.label}</span>
      </Link>
    );
  };

  return (
    <>
      <style>{CSS}</style>
      <IconTooltips />
      {open && header ? createPortal(<h1 className="side-nav-title">{header.title}</h1>, header.bar) : null}
      {wide && preference
        ? createPortal(
            <>
              <aside className="side-nav" data-open data-panel={panel ? true : undefined}>
                <div className="side-nav-rail">
                  {/* The logo's mark alone: the rail has no room for the name. */}
                  <div className="side-nav-mark">{brand}</div>
                  {home.map(renderDirect)}
                  {groups.map((section, index) => {
                    const name = section.label ?? "Menu";
                    const Icon = SECTION_ICONS[name] ?? iconFor(section.links[0]!.href);
                    const openHere = panel && index === shown;
                    return (
                      <button
                        key={section.label ?? index}
                        type="button"
                        className="side-nav-section-button"
                        aria-expanded={openHere}
                        data-current={index === current || undefined}
                        onClick={() => {
                          hideTip();
                          setPick({ path: pathname, index });
                          // A second click on the open section closes the panel.
                          setCollapsed(openHere);
                          // Coming from elsewhere, opening a section also opens its first page.
                          const first = section.links[0]!;
                          if (!openHere && index !== current) {
                            go(first.href);
                            router.push(first.href);
                          }
                        }}
                        {...(openHere ? {} : tipProps({ label: name, detail: section.links.map((link) => link.label).join(", "), Icon, rail: true }))}
                      >
                        <Icon size={17} aria-hidden />
                        <span>{name}</span>
                      </button>
                    );
                  })}
                  {rest.map(renderDirect)}
                  {/* Only a section with a sub menu has a panel to open or close. */}
                  {panel || current >= 0 ? (
                  <button
                    type="button"
                    className="side-nav-line"
                    onClick={() => {
                      hideTip();
                      if (shown < 0) setPick({ path: pathname, index: current });
                      setCollapsed(panel);
                    }}
                    aria-expanded={panel}
                    aria-label={panel ? "Close menu panel" : "Open menu panel"}
                    title={panel ? "Close menu panel" : "Open menu panel"}
                  >
                    <span aria-hidden />
                  </button>
                  ) : null}
                </div>
                <div className="side-nav-panel">
                  <nav className="side-nav-scroll" aria-label="Sidebar" onScroll={hideTip}>
                    {/* Every section stays in the page so its links can name the page in the header. */}
                    {groups.map((section, index) => (
                      <div key={section.label ?? index} className="side-nav-section" hidden={index !== shown}>
                        {section.links.map((link) => {
                          const Icon = iconFor(link.href);
                          return (
                            <Link
                              key={`${link.href} ${link.label}`}
                              href={link.href}
                              onClick={(event) => {
                                hideTip();
                                link.onClick?.(event);
                                if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) go(link.href);
                              }}
                              aria-current={isActive(link) ? "page" : undefined}
                              className="side-nav-link"
                              {...tipProps({ label: link.label, detail: link.description ?? DETAILS[segmentOf(link.href)], Icon })}
                            >
                              <Icon size={17} aria-hidden />
                              <span className="side-nav-text">{link.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    ))}
                  </nav>
                </div>
              </aside>
              {tip ? (
                <div key={tip.label} className="side-nav-tip" data-rail={tip.rail || undefined} style={{ top: tip.top, "--arrow": `${tip.arrow}px` } as CSSProperties} aria-hidden>
                  <span className="side-nav-icon"><tip.Icon size={15} /></span>
                  <span>
                    <span className="side-nav-tip-title">{tip.label}</span>
                    {tip.detail ? <span className="side-nav-tip-text">{tip.detail}</span> : null}
                  </span>
                </div>
              ) : null}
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

/** Shows a choice just saved in Settings. */
function applyChoice(layout: Layout) {
  animate();
  saved = layout;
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
