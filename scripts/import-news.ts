import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadCurated, loadSnapshots, REPO_ROOT } from "../packages/core/src/index.ts";

type Source = { source: string; records: { id: string }[] };

export function catalogueIds(curated: { id: string }[], sources: Source[]): string[] {
  return [...new Set([...curated.map(r => r.id), ...sources.flatMap(s => s.records.map(r => r.id))])].sort();
}

export function importNews(before: string[], sources: Source[], date: string): string | null {
  const existing = new Set(before);
  const added = new Set<string>();
  const links = [];
  for (const s of [...sources].sort((a, b) => a.source.localeCompare(b.source))) {
    if (!s.records.some(r => !existing.has(r.id))) continue;
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(s.source)) throw new Error("Invalid catalogue source key");
    for (const { id } of s.records) if (!existing.has(id)) added.add(id);
    links.push("- [" + s.source + "](/devices/?source=" + s.source + ")");
  }
  if (added.size === 0) return null;
  const count = added.size === 1 ? "1 new device entry" : added.size.toLocaleString("en-US") + " new device entries";
  return [
    "---",
    "title: " + JSON.stringify(count + " in OpenDeviceDB"),
    "date: " + new Date(date).toISOString(),
    "summary: " + JSON.stringify("The latest imports added " + count + " to the catalogue."),
    "tags: [data]",
    "---",
    "",
    "Browse the upstream catalogues that contributed these entries:",
    "",
    ...links,
    "",
    "Device pages link to the upstream sources. An imported entry does not mean we tested the hardware ourselves.",
    "",
    "This update uses a template drafted with AI assistance.",
    "",
  ].join("\n");
}

if (import.meta.main) {
  const [mode, baseline, batch] = process.argv.slice(2);
  if (!baseline) throw new Error("Usage: import-news.ts before|publish BASELINE [RUN-ATTEMPT]");
  const snapshots = loadSnapshots();
  if (mode === "before") {
    writeFileSync(baseline, JSON.stringify(catalogueIds(loadCurated().map(x => x.record), snapshots)));
  } else if (mode === "publish" && /^\d+-\d+$/.test(batch ?? "")) {
    const now = new Date().toISOString();
    const post = importNews(JSON.parse(readFileSync(baseline, "utf8")), snapshots, now);
    if (post) {
      const file = join(REPO_ROOT, "news", now.slice(0, 10) + "-device-import-" + batch + ".md");
      writeFileSync(file, post, { flag: "wx" });
      console.log("Created " + file);
    } else {
      console.log("No new device IDs; no news post");
    }
  } else {
    throw new Error("Usage: import-news.ts before|publish BASELINE [RUN-ATTEMPT]");
  }
}
