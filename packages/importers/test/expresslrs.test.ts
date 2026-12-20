import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT, makeId, type Snapshot } from "@opendevicedb/core";
import { finalize } from "../src/lib.ts";
import { HANDSETS, fromTargets, productModel, targetGroup, type ElrsTargets } from "../src/sources/expresslrs.ts";

const ref = "test-revision", date = "2026-12-20";
const esp = { platform: "esp8285", firmware: "Unified_ESP8285_2400_RX", upload_methods: ["uart", "wifi", "betaflight"], min_version: "3.0.0" };
const targets: ElrsTargets = {
  radiomaster: {
    name: "RadioMaster",
    rx_2400: { rp1: { ...esp, product_name: "RadioMaster RP1 2.4GHz RX" } },
    tx_2400: { tx16s: { product_name: "RadioMaster TX16S MK2 Internal 2.4GHz TX", platform: "esp32", firmware: "Unified_ESP32_2400_TX", upload_methods: ["uart", "wifi", "etx"], min_version: "3.0.0" } },
  },
  frsky: {
    name: "Frsky",
    tx_900: { r9m: { product_name: "FrSky R9M 900MHz TX", platform: "stm32", firmware: "Frsky_TX_R9M", upload_methods: ["stlink", "stock", "wifi"], min_version: "3.0.0", max_version: "4.0.0" } },
  },
  matek: { name: "Matek Systems", rx_2400: { r24d: { ...esp, product_name: "MATEK R24-D 2.4GHz RX" } } },
  generic: { name: "Generic targets used as a base", rx_2400: { plain: { ...esp, product_name: "Generic ESP8285 2.4Ghz RX" } } },
  diy: { name: "DIY devices", tx_900: { ttgov2: { ...esp, product_name: "DIY TTGO V2 900MHz TX" } } },
};

test("ExpressLRS keeps vendor products and skips generic and DIY recipes", () => {
  const records = fromTargets(targets, ref, date);
  assert.deepEqual(records.map((r) => r.id).sort(), ["frsky/r9m-900mhz-tx", "matek-systems/r24-d-2-4ghz-rx", "radiomaster/rp1-2-4ghz-rx", "radiomaster/tx16s"]);
  const rx = records.find((r) => r.id === "radiomaster/rp1-2-4ghz-rx")!;
  assert.equal(rx.category, "radio");
  assert.equal(rx.status, "open-firmware");
  assert.deepEqual(rx.aliases, ["RadioMaster RP1 2.4GHz RX"]);
  assert.deepEqual(rx.identifiers, { chips: ["ESP8285"] });
  assert.match(rx.summary!, /2\.4 GHz receiver.*not an OpenDeviceDB hardware test/);
  assert.equal(rx.projects![0].url, `https://github.com/ExpressLRS/targets/blob/${ref}/targets.json`);
  assert.equal(finalize(records).invalid, 0);
});

test("ExpressLRS strips the brand word however upstream spells it", () => {
  assert.equal(productModel("matek", "Matek Systems", "MATEK R24-D 2.4GHz RX"), "R24-D 2.4GHz RX");
  assert.equal(productModel("happymodel", "Happymodel", "HappyModel ES24 2.4GHz TX"), "ES24 2.4GHz TX");
  assert.equal(productModel("axis", "Axisflying", "AXIS Thor 2.4GHz RX"), "Thor 2.4GHz RX");
  assert.equal(productModel("imrc", "ImmersionRC", "Ghost Atto 2.4GHz RX"), "Ghost Atto 2.4GHz RX");
  assert.deepEqual(targetGroup("rx_dual"), { role: "rx", band: "dual-band 2.4 GHz and 900 MHz" });
  assert.equal(targetGroup("name"), null);
});

test("ExpressLRS offers Wi-Fi only on ESP targets and never invents a route for STM32", () => {
  const records = fromTargets(targets, ref, date);
  const wifi = records.find((r) => r.id === "radiomaster/rp1-2-4ghz-rx")!.install![0];
  assert.equal(wifi.method, "vendor-upload");
  assert.equal(wifi.guide, "https://www.expresslrs.org/quick-start/receivers/updating/");
  assert.match(wifi.notes!, /UART, Wi-Fi, Betaflight passthrough/);
  const r9m = records.find((r) => r.id === "frsky/r9m-900mhz-tx")!;
  assert.equal(r9m.install![0].method, "other");
  assert.equal(r9m.install![0].difficulty, "hard");
  assert.match(r9m.install![0].firmware_constraints!, /3\.0\.0 as the minimum version and 4\.0\.0 as the maximum/);
  assert.equal(r9m.identifiers, undefined);
  assert.deepEqual(r9m.projects![0].freedom!.nonfree, undefined);
});

test("ExpressLRS attaches an internal module to its EdgeTX handset", () => {
  const handset = fromTargets(targets, ref, date).find((r) => r.id === "radiomaster/tx16s")!;
  assert.equal(handset.model, "TX16S");
  assert.equal(handset.summary, undefined);
  assert.equal(handset.identifiers, undefined);
  assert.match(handset.projects![0].name, /internal module/);
  assert.match(handset.install![0].firmware_constraints!, /^Only for handsets fitted with the ExpressLRS internal module/);
  // Every mapped handset must exist in the EdgeTX snapshot, or the entry would create a bare record.
  const edgetx: Snapshot = JSON.parse(readFileSync(join(REPO_ROOT, "data/imported/edgetx.json"), "utf8"));
  const ids = new Set(edgetx.records.map((r) => r.id));
  for (const [key, [vendor, model]] of Object.entries(HANDSETS)) assert.ok(ids.has(makeId(vendor, model)), `${key} has no EdgeTX record`);
});

test("ExpressLRS snapshot has one record per target and overlaps the catalogue only on mapped handsets", () => {
  const snap: Snapshot = JSON.parse(readFileSync(join(REPO_ROOT, "data/imported/expresslrs.json"), "utf8"));
  const ids = snap.records.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  const handsets = new Set(Object.values(HANDSETS).map(([vendor, model]) => makeId(vendor, model)));
  assert.deepEqual(snap.records.filter((r) => !r.summary).map((r) => r.id).sort(), [...handsets].sort());
});
