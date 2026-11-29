import assert from "node:assert/strict";
import { test } from "node:test";
import { splitIdeaSheets } from "../components/directory/idea-sheets";

test("write-ups split into sheets without breaking fences or losing text", () => {
  const sheets = splitIdeaSheets("Intro\n\n---\n\n## One\nA\n\n```\n## not a heading\n```\n\n---\n\n## Two\nB");
  assert.deepEqual(sheets.map((s) => s.title), ["Details", "One", "Two"]);
  assert.equal(sheets[0].markdown, "Intro");
  assert.ok(sheets[1].markdown.includes("## not a heading") && !sheets[1].markdown.endsWith("---"));
  assert.deepEqual(splitIdeaSheets("## Only\ntext").map((s) => s.title), ["Only"]);
  assert.deepEqual(splitIdeaSheets(""), []);
});
