"use client";

import { Check, Plus, Quote } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import type { Testimonial } from "@/lib/build-community";

type Props = {
  benefits: { title: string; text: string }[];
  sprints: { title: string; output: string }[];
  faq: { q: string; a: string }[];
  testimonials: Testimonial[];
};

const TABS = ["What you get", "Sprints", "Testimonials", "FAQ"] as const;
const CARD = "rounded-xl border border-[color:var(--card-border)] bg-[color:var(--background)]";

/** One panel, four tabs, so the page fits the screen without scrolling on desktop. */
export function BuildTabs({ benefits, sprints, faq, testimonials }: Props) {
  const [active, setActive] = useState(0);
  const id = useId();

  const onKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + TABS.length) % TABS.length;
    setActive(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)] shadow-card lg:h-full lg:max-h-[620px]">
      <div role="tablist" aria-label="About the cohort" onKeyDown={onKey} className="flex shrink-0 gap-1 overflow-x-auto border-b border-[color:var(--card-border)] p-2">
        {TABS.map((tab, i) => (
          <button
            key={tab}
            id={`${id}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={active === i}
            aria-controls={`${id}-panel`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            className={`flex-1 cursor-pointer whitespace-nowrap rounded-full px-2 py-2 text-[12px] font-semibold transition sm:px-3.5 sm:text-[13px] ${active === i ? "bg-[color:var(--foreground)] text-[color:var(--background)]" : "text-[color:var(--muted)] hover:bg-[color:var(--card-muted)] hover:text-[color:var(--foreground)]"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} className="site-scrollbar min-h-0 flex-1 p-4 sm:p-5 lg:overflow-y-auto">
        {active === 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:h-full lg:auto-rows-fr">
            {benefits.map((benefit) => (
              <li key={benefit.title} className={`${CARD} flex flex-col justify-center p-4`}>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[color:var(--accent-muted)] text-[color:var(--accent)]">
                  <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
                </span>
                <h3 className="mt-2.5 text-[14px] font-semibold">{benefit.title}</h3>
                <p className="mt-1 text-[13px] leading-5 text-[color:var(--muted)]">{benefit.text}</p>
              </li>
            ))}
          </ul>
        ) : null}

        {active === 1 ? (
          <ol className="grid gap-2.5 lg:h-full lg:auto-rows-fr">
            {sprints.map((sprint, i) => (
              <li key={sprint.title} className={`${CARD} flex items-center gap-4 px-4 py-3`}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[color:var(--accent-muted)] text-[13px] font-bold text-[color:var(--accent)]">{i + 1}</span>
                <h3 className="min-w-0 flex-1 text-[14px] font-semibold">{sprint.title}</h3>
                <p className="text-right text-[12.5px] text-[color:var(--muted)]">{sprint.output}</p>
              </li>
            ))}
          </ol>
        ) : null}

        {active === 2 ? (
          testimonials.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {testimonials.map((t) => (
                <li key={`${t.name}-${t.quote}`} className={`${CARD} p-4`}>
                  <figure>
                    <blockquote className="text-[14px] leading-6">“{t.quote}”</blockquote>
                    <figcaption className="mt-3 text-[12.5px]">
                      <span className="font-semibold">{t.name}</span>
                      {t.detail ? <span className="text-[color:var(--muted)]"> · {t.detail}</span> : null}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex min-h-[220px] flex-col items-center justify-center text-center lg:h-full">
              <Quote className="h-8 w-8 text-[color:var(--accent)]" strokeWidth={1.75} aria-hidden />
              <h3 className="mt-3 text-[17px] font-semibold">Be one of the first stories</h3>
              <p className="mt-2 max-w-sm text-[13px] leading-6 text-[color:var(--muted)]">
                Member testimonials will appear here once the first cohort has shipped. We only publish real ones, with permission.
              </p>
            </div>
          )
        ) : null}

        {active === 3 ? (
          <div className="space-y-2">
            {faq.map((item, i) => (
              <details key={item.q} name={`${id}-faq`} open={i === 0} className={`group ${CARD}`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Plus className="h-4 w-4 shrink-0 text-[color:var(--muted)] transition group-open:rotate-45" aria-hidden />
                </summary>
                <p className="px-4 pb-3.5 text-[13px] leading-6 text-[color:var(--muted)]">{item.a}</p>
              </details>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
