"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { countBy, weeklyActivity, type Count } from "@/components/dashboard/analytics";
import { IdeaTracker } from "@/components/dashboard/IdeaTracker";
import { TabError, TabShimmer } from "@/components/dashboard/states";
import { useDashboardData } from "@/components/dashboard/useDashboardData";
import { useIdeaBuckets } from "@/components/directory/useIdeaBuckets";
import { useAuth } from "@/lib/auth-context";
import { panelClass } from "@/lib/ui-classes";

// Validated light-surface pair; magnitude charts use the first hue only.
const SERIES = { saves: "#2a78d6" };

/** Headline counts, then charts of the ideas the user has saved and sorted into buckets. */
export function HomeTab() {
  const { user } = useAuth();
  const { favorites, loading, error } = useDashboardData();
  const { snapshot } = useIdeaBuckets(user?.id);

  if (loading) return <TabShimmer label="Loading dashboard" />;

  const buckets = snapshot?.buckets ?? [];
  const sorted = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const activity = weeklyActivity(favorites.map((f) => f.created_at), []);
  const stats = [
    { label: "Saved", value: favorites.length, hint: "Ideas" },
    { label: "This quarter", value: activity.reduce((sum, row) => sum + row.saves, 0), hint: "Saved in 12 weeks" },
    { label: "Buckets", value: buckets.length, hint: "Private lists" },
    { label: "Sorted", value: sorted, hint: "Ideas in buckets" },
  ];

  return (
    <div className="space-y-6">
      {error ? <TabError message={error} /> : null}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={`${panelClass} p-4`}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">{stat.value}</p>
            <p className="mt-1 text-xs text-[color:var(--muted)]">{stat.hint}</p>
          </div>
        ))}
      </section>

      <ActivityChart data={activity} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BarList title="Ideas per bucket" hint="Where your pipeline sits" rows={buckets.map((b) => ({ label: b.name, value: b.count }))} empty="No ideas in your buckets yet." />
        <BarList title="Saved by kind" hint="What your saved ideas say they are" rows={countBy(favorites.map((f) => f.item_subtitle || "Idea"))} empty="Nothing saved yet." />
      </div>

      <IdeaTracker compact />
    </div>
  );
}

function ChartHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h2 className="text-base font-bold tracking-tight">{title}</h2>
      <p className="text-xs text-[color:var(--muted)]">{hint}</p>
    </div>
  );
}

function ActivityChart({ data }: { data: ReturnType<typeof weeklyActivity> }) {
  const quiet = data.every((row) => row.saves === 0);
  const series = [{ key: "saves" as const, name: "Ideas saved" }];

  return (
    <section className={`${panelClass} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ChartHeading title="Activity" hint="Per week, last 12 weeks" />
        <ul className="flex flex-wrap gap-4 text-xs text-[color:var(--muted)]">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES[s.key] }} />
              {s.name}
            </li>
          ))}
        </ul>
      </div>
      {quiet ? (
        <p className="py-16 text-center text-sm text-[color:var(--muted)]">No activity in the last 12 weeks.</p>
      ) : (
        <div className="mt-5 h-64" aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={2} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
              <CartesianGrid vertical={false} stroke="var(--card-border)" />
              <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} />
              <Tooltip
                cursor={{ fill: "var(--card-muted)" }}
                contentStyle={{ background: "var(--card)", border: "1px solid var(--card-border)", borderRadius: 12, fontSize: 12 }}
                itemStyle={{ color: "var(--foreground)" }}
              />
              {series.map((s) => (
                <Bar key={s.key} dataKey={s.key} name={s.name} fill={SERIES[s.key]} radius={[4, 4, 0, 0]} maxBarSize={18} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <table className="sr-only">
        <caption>Weekly activity</caption>
        <thead>
          <tr>
            <th scope="col">Week of</th>
            {series.map((s) => (
              <th key={s.key} scope="col">{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.week}</th>
              <td>{row.saves}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Single-series horizontal bars with every value written out. */
function BarList({ title, hint, rows, empty }: { title: string; hint: string; rows: Count[]; empty: string }) {
  const most = Math.max(0, ...rows.map((r) => r.value));
  return (
    <section className={`${panelClass} p-5 sm:p-6`}>
      <ChartHeading title={title} hint={hint} />
      {most === 0 ? (
        <p className="py-10 text-center text-sm text-[color:var(--muted)]">{empty}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((row) => (
            <li key={row.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_2.5rem] items-center gap-3 text-xs">
              <span className="truncate font-semibold" title={row.label}>{row.label}</span>
              <span className="h-2.5" aria-hidden>
                <span className="block h-full rounded-r" style={{ width: `${(row.value / most) * 100}%`, background: SERIES.saves }} />
              </span>
              <span className="text-right tabular-nums text-[color:var(--muted)]">{row.value}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
