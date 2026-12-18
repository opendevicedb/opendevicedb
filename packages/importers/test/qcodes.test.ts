import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeRecords, search, toIndexEntry } from "@opendevicedb/core";
import { finalize } from "../src/lib.ts";
import { DRIVERS, EXCLUDED, directVisaDrivers, drivers, fromDrivers, instrumentClasses, publishedPythonRequirement, pythonClasses } from "../src/sources/qcodes.ts";

test("qcodes table names concrete models only, never a reviewed exclusion", () => {
  const classes = DRIVERS.map((d) => d[1]);
  assert.equal(new Set(classes).size, classes.length, "each driver class appears once");
  for (const c of classes) assert.ok(!EXCLUDED.has(c), `${c} is both imported and excluded`);
  for (const d of drivers()) {
    assert.doesNotMatch(d.model, /x{2,}|series|Base$/i, `${d.cls} maps to a family name`);
    assert.ok(d.file.endsWith(".py"));
  }
});

test("qcodes driver naming two products gives one record per product, each naming the other", () => {
  const items = drivers([["rigol/Rigol_DP832.py", "RigolDP832", ["DP832", "DP832A"]]]);
  const f = finalize(fromDrivers(items, "v0.62.0", "2026-11-10"));
  assert.equal(f.invalid, 0);
  assert.deepEqual(f.records.map((r) => r.id), ["rigol/dp832", "rigol/dp832a"]);
  assert.match(f.records[0].summary!, /also covers the DP832A/);
  assert.equal(f.records[0].projects![0].url, "https://github.com/microsoft/Qcodes/blob/v0.62.0/src/qcodes/instrument_drivers/rigol/Rigol_DP832.py");
  assert.equal(f.records[0].install![0].guide, f.records[0].projects![0].url);
});

test("qcodes records validate and do not claim a hardware test", () => {
  const f = finalize(fromDrivers(drivers(), "v0.62.0", "2026-11-10"));
  assert.equal(f.invalid, 0);
  assert.equal(f.records.length, drivers().length - 2);
  for (const r of f.records) {
    assert.equal(r.status, "controllable");
    assert.match(r.summary!, /not an OpenDeviceDB hardware test/);
  }
});

test("qcodes searches both historical brands without dropping either driver", () => {
  const items = drivers().reverse(); // the canonical brand and setup order do not depend on table order
  const { records } = finalize(fromDrivers(items, "v0.63.0", "2026-12-14"));
  const index = records.map((r) => toIndexEntry(r));
  for (const model of ["34410A", "34411A"]) {
    const id = `keysight/${model.toLowerCase()}`;
    const record = records.find((r) => r.id === id)!;
    assert.ok(record);
    assert.deepEqual(record.aliases, [`Agilent ${model}`]);
    for (const vendor of ["Agilent", "Keysight"]) {
      assert.deepEqual(search(index, `${vendor} ${model}`).map((r) => r.id), [id]);
    }
    const names = [`QCoDeS (Keysight${model})`, `QCoDeS (Agilent${model})`];
    assert.deepEqual(record.projects?.map((p) => p.name), names);
    assert.deepEqual(record.projects?.map((p) => p.url), [
      `https://github.com/microsoft/Qcodes/blob/v0.63.0/src/qcodes/instrument_drivers/Keysight/Keysight_${model}_submodules.py`,
      `https://github.com/microsoft/Qcodes/blob/v0.63.0/src/qcodes/instrument_drivers/agilent/Agilent_${model}.py`,
    ]);
    assert.deepEqual(record.install?.map((route) => route.project), names);
    assert.deepEqual(record.install?.map((route) => route.guide), record.projects?.map((p) => p.url));
    assert.deepEqual(mergeRecords(record, record).install?.map((route) => route.project), names);
  }
});

test("qcodes does not merge unrelated products with matching model strings", () => {
  const items = drivers([
    ["agilent/Agilent_34465A.py", "Agilent34465A", "34465A"],
    ["Keysight/Keysight_34465A.py", "Keysight34465A", "34465A"],
  ]);
  assert.deepEqual(fromDrivers(items, "v0.63.0").map((r) => r.id), ["agilent/34465a", "keysight/34465a"]);
});

test("qcodes class scanners read top-level classes and flag only instrument subclasses for review", () => {
  const src = `class Keithley2400(VisaInstrument):\n    pass\nclass Keithley2450Buffer(InstrumentChannel):\n    pass\nclass _Private(Instrument):\n    pass\nclass Helper:\n    pass\n    class Nested(Instrument):\n        pass\n`;
  assert.deepEqual(pythonClasses(src), ["Keithley2400", "Keithley2450Buffer", "_Private", "Helper"]);
  assert.deepEqual(instrumentClasses(src), ["Keithley2400"]);
});

test("qcodes uses Python metadata from the matching published release only", () => {
  assert.equal(publishedPythonRequirement("v0.63.0", { info: { version: "0.63.0", requires_python: ">=3.12" } }), ">=3.12");
  assert.equal(publishedPythonRequirement("v0.64.0", { info: { version: "0.64.0", requires_python: ">=3.13" } }), ">=3.13");
  assert.throws(() => publishedPythonRequirement("v0.63.0", { info: { version: "0.64.0", requires_python: ">=3.13" } }), /matching Python requirement/);
  assert.throws(() => publishedPythonRequirement("v0.63.0", { info: { version: "0.63.0" } }), /matching Python requirement/);
});

test("qcodes setup matches verified driver transport and retains a neutral fallback", () => {
  const full = drivers();
  const names = ["RigolDS1074Z", "MiniCircuitsRudat13G90Usb", "AlazarTechATS9360", "SignalHoundUSBSA124B", "RigolDP832"];
  const items = full.filter((d) => names.includes(d.cls));
  const sources = new Map([
    ["rigol/Rigol_DS1074Z.py", "class RigolDS1074Z(\n    VisaInstrument,\n): pass"],
    ["rigol/Rigol_DP832.py", "from qcodes import VisaInstrument\nclass DifferentDriver(VisaInstrument): pass\nclass RigolDP832(RigolDP8xxBase): pass"],
  ]);
  const visaClasses = directVisaDrivers(items, sources);
  const { records, invalid } = finalize(fromDrivers(items, "v0.63.0", "2026-12-18", { visaClasses, requiresPython: ">=3.12" }));
  assert.equal(invalid, 0);
  const notesByClass = (cls: string) => records.flatMap((r) => r.install ?? []).find((i) => i.project === `QCoDeS (${cls})`)?.notes ?? "";
  assert.match(notesByClass("RigolDS1074Z"), /VISA resource address/);
  assert.match(notesByClass("MiniCircuitsRudat13G90Usb"), /qcodes\[minicircuits-rudat\]==0\.63\.0.*Windows and pywinusb/);
  assert.match(notesByClass("AlazarTechATS9360"), /ATSApi\.dll/);
  assert.match(notesByClass("SignalHoundUSBSA124B"), /sa_api\.dll/);
  assert.match(notesByClass("RigolDP832"), /tagged driver/);
  for (const cls of names.slice(1)) assert.doesNotMatch(notesByClass(cls), /VISA|resource address|flash/i);
  for (const r of records) for (const route of r.install ?? []) {
    assert.equal(route.method, "host-software");
    assert.match(route.notes!, /^Use Python >=3\.12\./);
    assert.match(route.guide, /^https:\/\/github\.com\/microsoft\/Qcodes\/blob\/v0\.63\.0\//);
  }
  const future = fromDrivers(items, "v0.64.0", "2026-12-18");
  assert.ok(future.every((r) => r.install?.every((i) => !/Windows|\.dll|qcodes\[|>=3\.12/.test(i.notes ?? ""))));
});
