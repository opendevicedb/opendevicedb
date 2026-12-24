import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { retiredDeviceAliases, writeDeviceRedirects } from "../site/src/integrations/device-redirects.ts";

test("retired device HTML links point directly at existing canonical pages", (t) => {
  const out = mkdtempSync(join(tmpdir(), "odb-device-redirects-"));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const site = new URL("https://opendevicedb.org");
  const file = (id: string) => join(out, "devices", id, "index.html");
  function seed(id: string) {
    mkdirSync(dirname(file(id)), { recursive: true });
    writeFileSync(file(id), "device page");
  }
  for (const [, target] of retiredDeviceAliases) seed(target);

  const warnings: string[] = [];
  const warn = (message: string) => warnings.push(message);
  assert.equal(writeDeviceRedirects(out, site, retiredDeviceAliases, warn), 25);
  assert.deepEqual(warnings, []);
  for (const [former, target] of retiredDeviceAliases) {
    const html = readFileSync(file(former), "utf8");
    assert.ok(html.includes(`content="0; url=/devices/${target}/"`));
    assert.ok(html.includes(`rel="canonical" href="https://opendevicedb.org/devices/${target}/"`));
    assert.ok(html.includes(`<a href="/devices/${target}/"`));
    assert.equal(readFileSync(file(target), "utf8"), "device page");
  }
  assert.equal(existsSync(file("jumper/aion-t18-duo-tx")), false);
  seed("test/active");
  assert.equal(writeDeviceRedirects(out, site, [
    ["test/active", "jumper/t14"], ["test/retired", "test/missing"],
  ], warn), 0);
  assert.equal(warnings.length, 2);
  assert.equal(readFileSync(file("test/active"), "utf8"), "device page");
  assert.equal(existsSync(file("test/retired")), false);
  assert.throws(() => writeDeviceRedirects(out, site, [
    ["test/former", "test/middle"], ["test/middle", "jumper/t14"],
  ], warn), /redirect chain/);
  assert.throws(() => writeDeviceRedirects(out, site, [["../former", "jumper/t14"]], warn), /invalid ID/);
});
