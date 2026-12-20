"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { FilterSelect } from "@/components/ui/directory-controls";
import { DirectoryToolbar } from "@/components/ui/directory-toolbar";

/** The list toolbar for a page that only renders its cards or rows. */
export function ListTools({
  placeholder,
  noun,
  suffix,
  pick,
  children,
}: {
  placeholder: string;
  noun: [string, string];
  suffix?: string;
  /** A filter that is a different address, such as a funding round type. */
  pick?: { label: string; value: string; options: { value: string; label: string; href: string }[] };
  children: ReactNode;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const filters = pick
    ? {
        count: pick.value ? 1 : 0,
        onClear: () => router.push(pick.options[0].href),
        children: (
          <FilterSelect
            label={pick.label}
            value={pick.value}
            active={Boolean(pick.value)}
            onChange={(value) => router.push(pick.options.find((option) => option.value === value)?.href ?? pick.options[0].href)}
          >
            {pick.options.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </FilterSelect>
        ),
      }
    : undefined;
  return (
    <div className="space-y-5">
      <DirectoryToolbar search={query} onSearch={setQuery} domSearch placeholder={placeholder} noun={noun} suffix={suffix} filters={filters} />
      {children}
    </div>
  );
}
