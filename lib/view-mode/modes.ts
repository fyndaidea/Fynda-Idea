/**
 * Header view modes. A mode never hides anything: it moves the sections that matter for
 * that job to the top. "view" is the page's own order.
 */
export const VIEW_MODES = ["view", "builder", "marketer", "analyst"] as const;
export type ViewMode = (typeof VIEW_MODES)[number];

export const isViewMode = (value: unknown): value is ViewMode => VIEW_MODES.includes(value as ViewMode);

export const MODE_INFO: Record<ViewMode, { label: string; description: string }> = {
  view: { label: "View", description: "The standard layout" },
  builder: { label: "Builder", description: "Build and feature notes first" },
  marketer: { label: "Marketer", description: "Audience and launch notes first" },
  analyst: { label: "Analyst", description: "Market and revenue notes first" },
};

export type ModeSurface = "home" | "tool" | "company";

/** Block ids to lead with, in order. Ids a mode does not list keep their usual order below. */
export const MODE_PRIORITY: Record<ModeSurface, Record<ViewMode, readonly string[]>> = {
  home: {
    view: [],
    builder: ["home-tools", "home-ideas", "home-founders", "home-collections", "home-agencies"],
    marketer: ["home-social", "home-creators", "home-people", "home-articles", "home-tools"],
    analyst: ["home-companies", "home-tools", "home-founders", "home-ideas"],
  },
  tool: {
    view: [],
    builder: ["build", "specs", "product", "screenshots", "walkthrough", "capabilities", "workflow", "file-details"],
    marketer: ["marketing", "ads", "customers", "best-for", "use-cases", "product", "screenshots"],
    analyst: ["pricing", "evaluation", "rating", "alternatives", "changelog"],
  },
  company: {
    view: [],
    builder: ["products", "models", "services", "topics"],
    marketer: ["about", "services", "products", "collections"],
    analyst: ["funding", "investments", "similar"],
  },
};

export function arrange<T>(items: readonly T[], idOf: (item: T) => string, priority: readonly string[]): T[] {
  const rank = (item: T) => {
    const index = priority.indexOf(idOf(item));
    return index === -1 ? priority.length : index;
  };
  // Array sort is stable, so everything unlisted stays in the order it came.
  return [...items].sort((a, b) => rank(a) - rank(b));
}
