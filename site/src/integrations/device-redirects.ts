// Restore static page links retired by the ExpressLRS catalogue cleanup (#80).
// This map does not add records. Keep the unverified T18 Duo match out.
// T22 model-family evidence: https://fccid.io/2ANTI-T22/Letter/Declaration-Letter-of-Model-Difference-9577760
import type { AstroIntegration } from "astro";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

type Alias = readonly [formerId: string, canonicalId: string];

export const retiredDeviceAliases: readonly Alias[] = [
  ["helloradiosky/v16r-internal-2-4ghz-tx", "helloradiosky/v16r"],
  ["jumper/aion-bumblebee-2-4ghz-tx", "jumper/bumblebee"],
  ["jumper/aion-t-12-max-2-4ghz-tx", "jumper/t12-max"],
  ["jumper/aion-t-14-2-4ghz-tx", "jumper/t14"],
  ["jumper/aion-t-14-900m-tx", "jumper/t14"],
  ["jumper/aion-t-15-2-4ghz-tx", "jumper/t15"],
  ["jumper/aion-t-15-900m-tx", "jumper/t15"],
  ["jumper/aion-t-20-2-4ghz-tx", "jumper/t20"],
  ["jumper/aion-t-20-2-4ghz-v2-tx", "jumper/t20-v2"],
  ["jumper/aion-t-20-900m-tx", "jumper/t20"],
  ["jumper/aion-t-20-900m-v2-tx", "jumper/t20-v2"],
  ["jumper/aion-t-lite-2-4ghz-tx", "jumper/t-lite"],
  ["jumper/aion-t-pro-2-4ghz-tx", "jumper/t-pro"],
  ["jumper/aion-t-pro-900m-tx", "jumper/t-pro"],
  ["jumper/aion-t-pros-2-4ghz-tx", "jumper/t-pro-s"],
  ["jumper/aion-t-pros-900m-tx", "jumper/t-pro-s"],
  ["jumper/aion-t15-duo-tx", "jumper/t15-pro"],
  ["jumper/aion-t15-h7-2-4ghz-tx", "jumper/t15-h7"],
  ["jumper/aion-t22-duo-tx", "jumper/t22"],
  ["jumper/gemini-t-20-2-4ghz-tx", "jumper/t20-gemini"],
  ["radiomaster/ax12-2-4-900-tx", "radiomaster/ax12"],
  ["radiomaster/gx10-2-4-900-tx", "radiomaster/gx10"],
  ["radiomaster/mt8-internal-2-4ghz-tx", "radiomaster/mt8"],
  ["radiomaster/t8l-internal-2-4ghz-tx", "radiomaster/t8l"],
  ["siyi/fm30-mini-2-4ghz-rx-as-tx", "siyi/fm30-mini-2-4ghz-rx"],
];

const validId = /^[a-z0-9-]+\/[a-z0-9-]+$/;
const route = (id: string) => `/devices/${id}/`;

export function writeDeviceRedirects(out: string, site: URL, aliases: readonly Alias[], warn: (message: string) => void): number {
  const sources = new Set(aliases.map(([former]) => former));
  if (sources.size !== aliases.length || aliases.some(([former, target]) =>
    !validId.test(former) || !validId.test(target) || sources.has(target))) {
    throw new Error("Device redirect map has an invalid ID, duplicate source, or redirect chain");
  }

  let written = 0;
  for (const [former, target] of aliases) {
    const targetPath = route(target);
    const dir = join(out, route(former));
    const file = join(dir, "index.html");
    if (existsSync(file) || !existsSync(join(out, targetPath, "index.html"))) {
      warn(`skipping retired device ${former}: source exists or destination ${target} is missing`);
      continue;
    }
    const canonical = new URL(targetPath, site).href;
    mkdirSync(dir, { recursive: true });
    // GitHub Pages has no configurable HTTP redirects. Use HTML refresh and a
    // normal link, so both work without JavaScript. Not added to Astro's page
    // inventory, sitemap, or static API.
    writeFileSync(file, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Device page moved | OpenDeviceDB</title>
<link rel="canonical" href="${canonical}"><meta http-equiv="refresh" content="0; url=${targetPath}">
</head><body><main><p>This device page has moved. <a href="${targetPath}">Open the current device page</a>.</p></main></body></html>
`, { flag: "wx" });
    written++;
  }
  return written;
}

export default function deviceRedirects(site: string): AstroIntegration {
  return {
    name: "odb-device-redirects",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const count = writeDeviceRedirects(fileURLToPath(dir), new URL(site), retiredDeviceAliases, (msg) => logger.warn(msg));
        logger.info(`wrote ${count} retired device redirects`);
      },
    },
  };
}
