import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { ideaSectionEditSchema } from "../lib/ideas/section-edit";
import { ideaBodySections, replaceIdeaBodySection } from "../components/directory/idea-outline";

test("section edits cannot change publication, identity, ownership, or other sections", () => {
  assert.ok(ideaSectionEditSchema.safeParse({ section: "overview", revision: 2, title: "New title", summary: "Updated" }).success);
  for (const extra of [{ status: "draft" }, { slug: "other" }, { user_id: randomUUID() }, { body: "overwrite another section" }]) {
    assert.equal(ideaSectionEditSchema.safeParse({ section: "overview", revision: 2, title: "New title", summary: "Updated", ...extra }).success, false);
  }
  assert.equal(ideaSectionEditSchema.safeParse({ section: "overview", revision: -1, title: "", summary: "" }).success, false);
});
test("editing one Markdown section preserves its neighbors, intro, duplicate headings and fenced examples", () => {
  const markdown = "Intro\r\n\r\n## Details\r\nFirst section.\r\n\r\n~~~md\r\n## Example only\r\n~~~\r\n\r\n## Details\r\nLast section.\r\n";
  const sections = ideaBodySections(markdown);
  assert.equal(sections.length, 2);
  assert.equal(sections[0].title, "Details");
  assert.equal(sections[1].title, "Details");
  const updated = replaceIdeaBodySection(markdown, sections[1], "## Details\nChanged content.\n");
  assert.equal(updated.slice(0, sections[1].start), markdown.slice(0, sections[1].start));
  assert.ok(updated.endsWith("Changed content.\n"));
  assert.ok(replaceIdeaBodySection(markdown, sections[0], "## New section\nReplacement").endsWith(sections[1].source));
});

