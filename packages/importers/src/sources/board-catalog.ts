// Read definitions as data at an immutable upstream commit.
import { githubFiles, githubRaw, mapLimit } from "../lib.ts";
import type { DeviceRecord } from "@opendevicedb/core";

export async function definitions(repo: string, ref: string, pattern: RegExp,
  parse: (path: string, text: string) => DeviceRecord | null): Promise<DeviceRecord[]> {
  const files = (await githubFiles(repo, ref)).filter(path => pattern.test(path));
  const rows = await mapLimit(files, 8, async path => parse(path, await githubRaw(repo, ref, path)));
  const records = rows.filter((r): r is DeviceRecord => r !== null);
  if (!records.length) throw Error(`No eligible definitions in ${repo} at ${ref}`);
  return records;
}

export function blob(repo: string, ref: string, path: string): string {
  return `https://github.com/${repo}/blob/${ref}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
