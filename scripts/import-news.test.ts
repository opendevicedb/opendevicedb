import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogueIds, importNews } from "./import-news.ts";

const at = "2026-12-12T00:00:00Z";
const source = (key: string, ...ids: string[]) => ({ source: key, records: ids.map(id => ({ id })) });

test("the baseline includes curated and imported IDs without duplicates", () => {
  assert.deepEqual(catalogueIds([{ id: "vendor/b" }], [source("source-a", "vendor/a", "vendor/b")]), ["vendor/a", "vendor/b"]);
});

test("reimports, removals and additions to a source that already existed in the catalogue do not make news", () => {
  assert.equal(importNews(["vendor/a", "vendor/b"], [source("source-a", "vendor/a"), source("source-b", "vendor/a")], at), null);
});

test("a batch counts each new device once and credits every contributing source", () => {
  const post = importNews(["vendor/a"], [
    source("source-b", "vendor/a", "vendor/c"),
    source("source-a", "vendor/c", "vendor/d"),
    source("unchanged", "vendor/a"),
  ], at);
  assert.match(post!, /title: "2 new device entries in OpenDeviceDB"/);
  assert.match(post!, /2026-12-12T00:00:00\.000Z/);
  assert.match(post!, /source=source-a/);
  assert.match(post!, /source=source-b/);
  assert.doesNotMatch(post!, /source=unchanged/);
  assert.match(post!, /drafted with AI assistance/);
});

test("invalid source keys cannot inject inline Markdown or HTML", () => {
  assert.throws(() => importNews([], [source("x) <img>", "vendor/a")], at), /Invalid catalogue source key/);
});
