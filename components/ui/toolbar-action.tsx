"use client";

import { Bot, CheckCheck, CircleDollarSign, Download, Home, Landmark, Newspaper, Plus, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const ICONS = { add: Plus, close: X, news: Newspaper, investors: Landmark, funding: CircleDollarSign, download: Download, latest: Sparkles, read: CheckCheck, home: Home, ai: Bot };

/**
 * A page's own button, shown as an icon in the list toolbar's row. The name is its tooltip.
 * A page with no toolbar on screen shows it at the right instead.
 */
export function ToolbarAction({
  label,
  icon,
  href,
  download,
  pressed,
  onClick,
}: {
  label: string;
  icon: keyof typeof ICONS;
  href?: string;
  download?: boolean;
  pressed?: boolean;
  onClick?: () => void;
}) {
  const [slot, setSlot] = useState<Element | null | undefined>(undefined);
  useEffect(() => {
    const find = () => setSlot(document.querySelector("main [data-toolbar-actions]") ?? document.querySelector("[data-toolbar-actions]"));
    find();
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const Icon = ICONS[icon];
  const className = `inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[color:var(--card-border)] ${
    pressed ? "bg-[color:var(--foreground)] text-[color:var(--background)]" : "bg-[color:var(--card)] text-[color:var(--foreground)] hover:bg-[color:var(--card-muted)]"
  }`;
  const inner = <Icon className="h-4 w-4" aria-hidden />;
  const button = href ? (
    download ? (
      <a href={href} download aria-label={label} className={className}>{inner}</a>
    ) : (
      <Link href={href} aria-label={label} className={className}>{inner}</Link>
    )
  ) : (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={pressed} className={className}>{inner}</button>
  );

  if (slot === undefined) return null;
  return slot ? createPortal(button, slot) : <span className="ml-2 inline-flex justify-end self-end">{button}</span>;
}
