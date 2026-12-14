import type { ViewMode } from "@/lib/view-mode/modes";
import type { IdeaSheet } from "./idea-sheets";

/** A write-up names its own headings, so a mode leads with the ones whose titles match. */
const LEADS: Record<ViewMode, RegExp | null> = {
  view: null,
  builder: /build|mvp|tech|stack|feature|solution|product/i,
  marketer: /market(ing)?\b|audience|customer|distribution|channel|launch|growth/i,
  analyst: /revenue|pricing|monetis|monetiz|competit|market size|risk|validation|demand/i,
};

export function arrangeSheets(sheets: IdeaSheet[], mode: ViewMode): IdeaSheet[] {
  const lead = LEADS[mode];
  if (!lead) return sheets;
  return [...sheets.filter((sheet) => lead.test(sheet.title)), ...sheets.filter((sheet) => !lead.test(sheet.title))];
}
