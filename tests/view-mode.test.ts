import assert from "node:assert/strict";
import test from "node:test";
import { MODE_PRIORITY, arrange, isViewMode } from "../lib/view-mode/modes";

const PAGE = ["about", "build", "pricing", "marketing", "faq"];
const order = (mode: keyof typeof MODE_PRIORITY.tool) => arrange(PAGE, (id) => id, MODE_PRIORITY.tool[mode]);

test("view mode keeps the page's own order", () => {
  assert.deepEqual(order("view"), PAGE);
});

test("builder mode leads with build analysis and hides nothing", () => {
  assert.equal(order("builder")[0], "build");
  assert.deepEqual([...order("builder")].sort(), [...PAGE].sort());
});

test("unknown saved values are not modes", () => {
  assert.equal(isViewMode("admin"), false);
  assert.equal(isViewMode("builder"), true);
});
