"use client";

import { useState, type ReactNode } from "react";
import { DirectoryToolbar } from "@/components/ui/directory-toolbar";

/** The list toolbar for a page that only renders its cards or rows. */
export function ListTools({ placeholder, noun, children }: { placeholder: string; noun: [string, string]; children: ReactNode }) {
  const [query, setQuery] = useState("");
  return (
    <div className="space-y-5">
      <DirectoryToolbar search={query} onSearch={setQuery} domSearch placeholder={placeholder} noun={noun} />
      {children}
    </div>
  );
}
