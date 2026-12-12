/** Pure helpers behind the dashboard charts. */

export type Count = { label: string; value: number };

/** The largest groups first; anything past `limit` is folded into "Other". */
export function countBy(labels: string[], limit = 6): Count[] {
  const totals = new Map<string, number>();
  for (const label of labels) totals.set(label, (totals.get(label) ?? 0) + 1);
  const sorted = [...totals]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  if (sorted.length <= limit) return sorted;
  const rest = sorted.slice(limit - 1).reduce((sum, row) => sum + row.value, 0);
  return [...sorted.slice(0, limit - 1), { label: "Other", value: rest }];
}

/** Monday 00:00 local time of the week holding `date`. */
function weekStart(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

/** Saves and bucket moves per week for the last `weeks` weeks, oldest first. */
export function weeklyActivity(savedAt: string[], movedAt: string[], weeks = 12, now = new Date()) {
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const start = weekStart(now);
    start.setDate(start.getDate() - 7 * (weeks - 1 - i));
    return {
      key: start.getTime(),
      week: start.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      saves: 0,
      moves: 0,
    };
  });
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  const add = (dates: string[], field: "saves" | "moves") => {
    for (const iso of dates) {
      const row = byKey.get(weekStart(new Date(iso)).getTime());
      if (row) row[field] += 1;
    }
  };
  add(savedAt, "saves");
  add(movedAt, "moves");
  return buckets;
}
