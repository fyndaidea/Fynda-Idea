// Plain rules over what the project already holds. Stands in until the analysis is written by AI.
import type { VaultFile, VaultItem, VaultProject } from "./types";

export type Analysis = { good: string[]; wrong: string[]; next: string[] };

export type Metric = { name: string; points: { date: string; value: number }[]; latest: number; change: number | null };

/** Entries of the same name, oldest first. */
export function metricsOf(items: VaultItem[]): Metric[] {
  const byName = new Map<string, { name: string; points: { date: string; value: number }[] }>();
  for (const item of items) {
    if (item.kind !== "metric" || item.value === null || !item.date) continue;
    const key = item.title.trim().toLowerCase();
    const metric = byName.get(key) ?? { name: item.title.trim(), points: [] };
    metric.points.push({ date: item.date, value: item.value });
    byName.set(key, metric);
  }
  return [...byName.values()].map((metric) => {
    const points = metric.points.sort((a, b) => a.date.localeCompare(b.date));
    const latest = points[points.length - 1]!.value;
    const previous = points.length > 1 ? points[points.length - 2]!.value : null;
    return { ...metric, points, latest, change: previous === null ? null : latest - previous };
  });
}

export function analyse(project: VaultProject, items: VaultItem[], files: VaultFile[], now = new Date()): Analysis {
  const good: string[] = [];
  const wrong: string[] = [];
  const next: string[] = [];
  const tasks = items.filter((i) => i.kind === "task");
  const done = tasks.filter((i) => i.status === "done").length;
  const doing = tasks.filter((i) => i.status === "doing").length;
  const ideas = items.filter((i) => i.kind === "idea").length;
  const references = items.filter((i) => i.kind === "reference").length;

  if (project.description.trim().length >= 80) good.push("The project is described clearly enough to share.");
  else {
    wrong.push("The description is missing or very short.");
    next.push("Write who it is for, the problem and how you will solve it.");
  }
  if (!tasks.length) {
    wrong.push("No tasks yet, so progress cannot be seen.");
    next.push("Add the first few tasks.");
  } else {
    if (done) good.push(`${done} of ${tasks.length} tasks are done.`);
    else wrong.push("No task has been finished yet.");
    if (doing > 3) wrong.push(`${doing} tasks are in progress at once.`);
    if (done < tasks.length && !doing) next.push("Pick one task and start it.");
  }
  for (const metric of metricsOf(items)) {
    if (metric.change === null) next.push(`Add a second ${metric.name} reading to see its direction.`);
    else if (metric.change > 0) good.push(`${metric.name} went up in the latest reading.`);
    else if (metric.change < 0) wrong.push(`${metric.name} went down in the latest reading.`);
  }
  if (!items.some((i) => i.kind === "metric")) next.push("Log a number you want to move, such as users or revenue.");
  if (references) good.push(`${references} ${references === 1 ? "reference" : "references"} saved to learn from.`);
  else next.push("Add a product you want to learn from as a reference.");
  if (!ideas) next.push("Brainstorm a few ideas before building further.");
  if (!files.length) next.push("Upload a screenshot or a document.");

  const last = [project.updatedAt, ...items.map((i) => i.createdAt)].sort().at(-1)!;
  if (now.getTime() - new Date(last).getTime() > 14 * 86_400_000) wrong.push("Nothing has been added for over two weeks.");

  return { good, wrong, next };
}

/** Sample text for the "Generate" buttons until a model writes it. */
export const SAMPLE = {
  description: (name: string) =>
    `${name} helps [who] to [do what]. Today they struggle with [problem]. ${name} solves it by [approach], and is different because [reason].`,
  ideas: (name: string) => [
    { title: `Smallest version of ${name}`, body: "What is the one job it must do on day one? Leave everything else out." },
    { title: "First ten users", body: "Where do they already gather, and what would make them try it this week?" },
    { title: "Why it could fail", body: "List the riskiest assumption and a cheap way to test it." },
  ],
  tasks: ["Talk to five likely users", "Sketch the main screen", "Build the first working flow", "Share it and collect feedback"],
};
