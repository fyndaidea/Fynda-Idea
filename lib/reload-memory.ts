/** What was open in this tab, so refreshing the page can bring it back. */
const PREFIX = "fynda-open:";

export function remember(name: string, value: unknown) {
  try {
    sessionStorage.setItem(PREFIX + name, JSON.stringify({ path: window.location.pathname, value }));
  } catch {
    // Blocked storage: a refresh simply starts with nothing open.
  }
}

export function forget(name: string) {
  try {
    sessionStorage.removeItem(PREFIX + name);
  } catch {}
}

/** Only after a refresh of the same page; arriving any other way opens nothing. */
export function recall<T>(name: string): T | null {
  try {
    const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (navigation?.type !== "reload") return null;
    const saved = JSON.parse(sessionStorage.getItem(PREFIX + name) ?? "null") as { path: string; value: T } | null;
    return saved?.path === window.location.pathname ? saved.value : null;
  } catch {
    return null;
  }
}
