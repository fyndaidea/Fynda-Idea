"use client";

import { ChevronDown, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./square-card.module.css";

/** Three dots that open the card's actions; a click elsewhere, Escape or a choice closes it. */
function CardMenu({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div ref={ref} className={styles.menu} data-menu-open={open || undefined}>
      <button type="button" className={styles.dots} aria-label={`Actions for ${title}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <MoreHorizontal size={16} aria-hidden />
      </button>
      {/* Stays in the page while closed, so a share can finish after the click that closes it. */}
      <div className={styles.items} hidden={!open} onClick={() => setOpen(false)}>
        {children}
      </div>
    </div>
  );
}

/** The one list card: compact until "View more" opens the rest of it. */
export function SquareCard({
  href,
  label,
  overlay,
  logo,
  title,
  featured,
  badges,
  corner,
  actions,
  updated,
  meta,
  pill,
  tagline,
  foot,
  more,
}: {
  href?: string;
  label?: string;
  /** A link of the page's own, in place of `href`. It is given the class that covers the card. */
  overlay?: (className: string) => ReactNode;
  logo?: ReactNode;
  title: string;
  featured?: boolean;
  badges?: ReactNode;
  corner?: ReactNode;
  /** Buttons and links for the three-dot menu on the title row. */
  actions?: ReactNode;
  /** When it last changed; on its own line under the title. */
  updated?: string;
  meta?: ReactNode;
  pill?: ReactNode;
  tagline?: string;
  /** Shown whether or not the card is open. */
  foot?: ReactNode;
  /** Shown only when it is open. */
  more?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`${styles.card} square-card group`} data-open={open || undefined}>
      {overlay ? overlay(styles.overlay) : href ? <Link href={href} className={styles.overlay} aria-label={label ?? `View ${title}`} /> : null}
      <div className={styles.body} data-actions={actions ? true : undefined}>
        {actions ? <CardMenu title={title}>{actions}</CardMenu> : null}
        <div className={styles.head}>
          {logo}
          <div className={styles.titles}>
            <div className={styles.titleRow}>
              <h3 className={styles.title}>{title}</h3>
              {featured ? <span className={styles.featured}>Featured</span> : null}
              {badges}
              {corner ? <span className={styles.corner}>{corner}</span> : null}
            </div>
            {updated ? <p className={styles.updated}>{updated}</p> : null}
            {meta ? <p className={styles.meta}>{meta}</p> : null}
            {pill ? <span className={styles.pill}>{pill}</span> : null}
          </div>
        </div>
        {tagline ? <p className={styles.tagline}>{tagline}</p> : null}
        {open && more ? <div className={styles.more}>{more}</div> : null}
        {foot ? <div className={styles.foot}>{foot}</div> : null}
      </div>
      <button type="button" className={`${styles.toggle} square-card-toggle`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "View less" : "View more"}
        <ChevronDown size={14} aria-hidden />
      </button>
    </article>
  );
}
