export type IdeaSheet = { id: string; title: string; markdown: string };

/** Splits a write-up at `## ` headings (outside code fences); text before the first one becomes "Details". */
export function splitIdeaSheets(body: string): IdeaSheet[] {
  const parts: { title: string; lines: string[] }[] = [{ title: "Details", lines: [] }];
  let fenced = false;
  for (const line of (body ?? "").split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const heading = fenced ? null : /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) parts.push({ title: heading[1].replace(/[*_`]/g, ""), lines: [] });
    else parts[parts.length - 1].lines.push(line);
  }
  return parts
    // A trailing "---" only separated this section from the next.
    .map((part) => ({ title: part.title, markdown: part.lines.join("\n").trim().replace(/(^|\n)\s*---\s*$/, "").trim() }))
    .filter((part, index) => index > 0 || part.markdown)
    .map((part, index) => ({ id: `idea-section-${index + 1}`, ...part }));
}
