import assert from "node:assert/strict";
import test from "node:test";
import { analyse, metricsOf } from "../lib/vault/analysis";
import { newItem, projectChange, webUrl } from "../lib/vault/input";
import type { VaultItem, VaultProject } from "../lib/vault/types";

const project: VaultProject = { id: "p", name: "Demo", description: "", stage: "idea", url: "", updatedAt: "2026-01-20T00:00:00Z" };
const item = (over: Partial<VaultItem>): VaultItem => ({ id: "i", kind: "task", title: "t", body: "", status: "todo", url: "", value: null, date: null, createdAt: "2026-01-20T00:00:00Z", ...over });

test("saved links can only be web addresses", () => {
  assert.equal(webUrl("javascript:alert(1)"), null);
  assert.equal(webUrl("data:text/html,x"), null);
  assert.equal(webUrl("example.com"), "https://example.com/");
  assert.equal(webUrl(""), "");
});

test("bad project and item input is refused", () => {
  assert.equal(typeof projectChange({ name: "  " }), "string");
  assert.equal(typeof projectChange({ stage: "sold" }), "string");
  assert.equal(typeof newItem({ kind: "metric", title: "Users", value: "9", date: "2026-01-01" }), "string");
  assert.equal(typeof newItem({ kind: "metric", title: "Users", value: 9, date: "2026-02-30" }), "string");
  assert.equal(typeof newItem({ kind: "metric", title: "Users", value: 9, date: "2026-02-03" }), "object");
});

test("a metric is read in date order", () => {
  const [metric] = metricsOf([
    item({ kind: "metric", title: "Users", value: 8, date: "2026-01-02" }),
    item({ kind: "metric", title: "users", value: 10, date: "2026-01-01" }),
  ]);
  assert.equal(metric!.latest, 8);
  assert.equal(metric!.change, -2);
});

test("the analysis reports falls, stalls and finished work", () => {
  const result = analyse(
    project,
    [item({ status: "done" }), item({ kind: "metric", title: "Users", value: 10, date: "2026-01-01" }), item({ kind: "metric", title: "Users", value: 8, date: "2026-01-02" })],
    [],
    new Date("2026-03-01T00:00:00Z")
  );
  assert.ok(result.good.includes("1 of 1 tasks are done."));
  assert.ok(result.wrong.includes("Users went down in the latest reading."));
  assert.ok(result.wrong.includes("Nothing has been added for over two weeks."));
});
