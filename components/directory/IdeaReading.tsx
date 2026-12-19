"use client";

import { NoBuildStatus } from "@/components/buckets/NoBuildStatus";
import { useMemo, useRef, useState, type MouseEvent } from "react";
import { MarkdownBody } from "@/components/docs/markdown-body";
import type { Idea } from "@/lib/db/ideas-db";
import { splitIdeaSheets } from "./idea-sheets";
import "./idea-reading.css";
import { useViewMode } from "@/lib/view-mode/store";
import { arrangeSheets } from "./mode-sheets";

/**
 * Center column, laid out like the Fynda Tech tool page: a chip bar pinned to the top, then one
 * sheet per `## ` section of the write-up.
 */
export function IdeaReading({ idea }: { idea: Idea }) {
  const scroller = useRef<HTMLDivElement>(null);
  const mode = useViewMode();
  const sheets = useMemo(() => arrangeSheets(splitIdeaSheets(idea.body), mode), [idea.body, mode]);
  const [active, setActive] = useState("idea-overview");
  const items = [{ id: "idea-overview", title: "Overview" }, ...sheets];

  const track = () => {
    const pane = scroller.current;
    if (!pane) return;
    const line = pane.getBoundingClientRect().top + 96;
    let current = "idea-overview";
    for (const section of pane.querySelectorAll<HTMLElement>("section[id]")) if (section.getBoundingClientRect().top <= line) current = section.id;
    setActive(current);
  };
  const jump = (event: MouseEvent, id: string) => {
    event.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.current?.querySelector(`#${id}`)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    setActive(id);
  };

  const kicker = ["Idea", ...(idea.categories ?? []), idea.featured ? "Featured" : null].filter(Boolean).join(" · ");
  return (
    <div ref={scroller} className="ideas-split-reading idea-reading" onScroll={track}>
      {items.length > 1 ? (
        <nav className="idea-chips" aria-label="On this page">
          {items.map((item, index) => (
            <a key={item.id} href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined} onClick={(event) => jump(event, item.id)}>
              {index === 0 ? "Overview" : item.title}
            </a>
          ))}
        </nav>
      ) : null}
      <div className="idea-sheets">
        <section id="idea-overview" className="idea-sheet">
          <header><h3>At a glance</h3><span>{kicker}</span></header>
          <div>
            <h2 className="idea-reading-title">{idea.title}</h2>
            {idea.id ? <NoBuildStatus item={String(idea.id)} /> : null}
            {idea.summary ? <p className="idea-reading-lead">{idea.summary}</p> : null}
          </div>
        </section>
        {sheets.length ? sheets.map((sheet) => (
          <section key={sheet.id} id={sheet.id} className="idea-sheet">
            <header><h3>{sheet.title}</h3></header>
            <div>{sheet.markdown ? <MarkdownBody markdown={sheet.markdown} /> : <p className="idea-muted">Nothing recorded here.</p>}</div>
          </section>
        )) : <p className="idea-muted">No additional details have been added yet.</p>}
      </div>
    </div>
  );
}
