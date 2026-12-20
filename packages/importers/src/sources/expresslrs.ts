// ExpressLRS radio-control receivers and transmitter modules, from targets.json in
// github.com/ExpressLRS/targets (GPL-3.0), read at an immutable revision. That file is the
// list the ExpressLRS Configurator offers firmware for.
//
// Each entry is a product a vendor had approved upstream. The two groups that are not
// vendors ("Generic targets used as a base", "DIY devices") are build recipes, not products,
// and are skipped.
//
// A record is a physical product, so three kinds of target do not get a record of their own:
// - the internal module of a handset imported from EdgeTX joins that handset (HANDSETS), all
//   bands of one handset together;
// - the internal module of a handset with no EdgeTX record is named after the handset
//   (MODULE_HANDSETS), so that it joins an EdgeTX record with the same name when one appears;
// - a second firmware role for hardware that has a record joins that record (SAME_HARDWARE).
//
// Only identity and the documented update route are imported. Regulatory domains and output
// power are firmware settings and stay with the upstream documentation.
import { makeId, today, type DeviceRecord, type Freedom, type InstallRoute } from "@opendevicedb/core";
import { clean, githubRaw, githubRevision, type Source } from "../lib.ts";

const REPO = "ExpressLRS/targets";
const BRANCH = "master";
const PATH = "targets.json";
const LICENSE = "GPL-3.0";
const TX_GUIDE = "https://www.expresslrs.org/quick-start/transmitters/updating/";
const RX_GUIDE = "https://www.expresslrs.org/quick-start/receivers/updating/";
const PASSTHROUGH_GUIDE = "https://www.expresslrs.org/software/updating/betaflight-passthrough/";
const CONFIGURATOR = "https://github.com/ExpressLRS/ExpressLRS-Configurator/releases";

export interface ElrsTarget {
  product_name: string;
  platform: string;
  firmware: string;
  upload_methods: string[];
  min_version?: string;
  max_version?: string;
}
/** vendor key → { name, rx_2400: { id: target }, tx_900: {...}, ... } */
export type ElrsTargets = Record<string, Record<string, unknown>>;

/** Groups that hold base recipes and home-built designs, not vendor products. */
const NOT_VENDORS = new Set(["generic", "diy"]);

/** Vendor spelling already used in the catalogue, where the upstream group name differs. */
const VENDORS: Record<string, string> = {
  atomrc: "ATOMRC", brotherhobby: "Brotherhobby", flysky: "Flysky", frsky: "FrSky",
  helloradio: "HelloRadioSky", orbit: "Orbit", skystars: "SKYSTARS", tunerc: "TUNERC", zerodrag: "Zerodrag",
};

/** Brand words that open a product name without matching the group name. */
const PREFIXES: Record<string, string[]> = { axis: ["AXIS"], helloradio: ["HelloRadio"], matek: ["MATEK"] };

/**
 * Transmitters that are the internal module of a radio handset imported from EdgeTX, as
 * "<vendor key>/<band group>/<target id>" → the handset's vendor and model. Upstream marks
 * them by "Internal"/"Int" in the name, by the handset model as the name, or by its guide
 * for the handset ("Internal Jumper T20"); they all list EdgeTX passthrough as an upload
 * method. A handset sold with a 2.4 GHz or a 900 MHz module has one target per band.
 */
export const HANDSETS: Record<string, [vendor: string, model: string]> = {
  "betafpv/tx_2400/literadio3": ["BETAFPV", "LiteRadio 3 Pro"],
  "flysky/tx_2400/pa01": ["Flysky", "PA01"],
  "helloradio/tx_2400/v14": ["HelloRadioSky", "V14"],
  "helloradio/tx_2400/v16": ["HelloRadioSky", "V16"],
  "helloradio/tx_dual/v12": ["HelloRadioSky", "V12"],
  "helloradio/tx_dual/v15": ["HelloRadioSky", "V15"],
  "jumper/tx_2400/t-14": ["Jumper", "T14"],
  "jumper/tx_900/t-14": ["Jumper", "T14"],
  "jumper/tx_2400/t-15": ["Jumper", "T15"],
  "jumper/tx_900/t-15": ["Jumper", "T15"],
  "jumper/tx_2400/t-15-h7": ["Jumper", "T15-H7"],
  "jumper/tx_dual/t15pro": ["Jumper", "T15 Pro"],
  "jumper/tx_dual/t18duo": ["Jumper", "T18H7"],
  "jumper/tx_2400/t-20": ["Jumper", "T20"],
  "jumper/tx_900/t-20": ["Jumper", "T20"],
  "jumper/tx_2400/t-20-v2": ["Jumper", "T20 V2"],
  "jumper/tx_900/t-20-v2": ["Jumper", "T20 V2"],
  "jumper/tx_dual/t22pro": ["Jumper", "T22"],
  "jumper/tx_2400/t-lite": ["Jumper", "T-Lite"],
  "jumper/tx_2400/t-pro": ["Jumper", "T-Pro"],
  "jumper/tx_900/t-pro": ["Jumper", "T-Pro"],
  "jumper/tx_2400/t-pros": ["Jumper", "T-Pro S"],
  "jumper/tx_900/t-pros": ["Jumper", "T-Pro S"],
  "jumper/tx_2400/t12": ["Jumper", "T12 MAX"],
  "jumper/tx_2400/t12-1w": ["Jumper", "Bumblebee"],
  "radiomaster/tx_2400/boxer": ["RadioMaster", "Boxer"],
  "radiomaster/tx_2400/gx15": ["RadioMaster", "GX15"],
  "radiomaster/tx_2400/mt12": ["RadioMaster", "MT12"],
  "radiomaster/tx_2400/pocket": ["RadioMaster", "Pocket"],
  "radiomaster/tx_2400/tx12": ["RadioMaster", "TX12MK2"],
  "radiomaster/tx_2400/tx16s": ["RadioMaster", "TX16S"],
  "radiomaster/tx_2400/zorro": ["RadioMaster", "Zorro"],
  "radiomaster/tx_dual/gx12": ["RadioMaster", "GX12"],
  "radiomaster/tx_dual/tx15": ["RadioMaster", "TX15"],
  "radiomaster/tx_dual/tx16smk3": ["RadioMaster", "TX16S MK3"],
  "senduwing/tx_2400/h17": ["Senduwing", "H17"],
};

/**
 * Internal modules of handsets that have no EdgeTX record in the catalogue. The record is
 * named after the handset, which is what its owner looks up, and says that it covers the
 * module only. The Jumper T20 Gemini is sold in both T20 generations, so it is not attached
 * to one of them. A test fails when EdgeTX gains one of these: move it to HANDSETS then.
 */
export const MODULE_HANDSETS: Record<string, [vendor: string, model: string]> = {
  "helloradio/tx_2400/v16r": ["HelloRadioSky", "V16R"],
  "jumper/tx_2400/t-20-gemini": ["Jumper", "T20 Gemini"],
  "radiomaster/tx_2400/mt8": ["RadioMaster", "MT8"],
  "radiomaster/tx_2400/t8l": ["RadioMaster", "T8L"],
  "radiomaster/tx_dual/ax12": ["RadioMaster", "AX12"],
  "radiomaster/tx_dual/gx10": ["RadioMaster", "GX10"],
};

/**
 * A second firmware role for hardware that already has a record: the target joins the record
 * of `joins` as one more install route, with the upstream guide for that conversion.
 */
export const SAME_HARDWARE: Record<string, { joins: string; use: string; guide: string }> = {
  "siyi/tx_2400/rx_as_tx": {
    joins: "siyi/rx_2400/mini",
    use: "as a transmitter module",
    guide: "https://www.expresslrs.org/quick-start/transmitters/siyifm30/",
  },
};

const BANDS: Record<string, string> = { "2400": "2.4 GHz", "900": "900 MHz", dual: "dual-band 2.4 GHz and 900 MHz" };
const CHIPS: Record<string, string> = { esp32: "ESP32", "esp32-c3": "ESP32-C3", "esp32-s3": "ESP32-S3", esp8285: "ESP8285" };
const METHODS: Record<string, string> = {
  wifi: "Wi-Fi", uart: "UART", betaflight: "Betaflight passthrough", etx: "EdgeTX passthrough",
  stlink: "ST-Link", stock: "stock bootloader", dfu: "DFU",
};

/** "tx_2400" → transmitter on 2.4 GHz; null for anything that is not a target group. */
export function targetGroup(key: string): { role: "tx" | "rx"; band: string } | null {
  const m = key.match(/^(tx|rx)_(2400|900|dual)$/);
  return m ? { role: m[1] as "tx" | "rx", band: BANDS[m[2]] } : null;
}

/** Model as upstream names the product, without the leading brand word. */
export function productModel(vendorKey: string, groupName: string, productName: string): string {
  const name = clean(productName);
  const brands = [groupName, clean(groupName).split(" ")[0], VENDORS[vendorKey] ?? "", ...(PREFIXES[vendorKey] ?? [])].filter(Boolean);
  for (const b of brands.sort((x, y) => y.length - x.length)) {
    if (name.toLowerCase().startsWith(b.toLowerCase() + " ")) return name.slice(b.length + 1).trim();
  }
  return name;
}

const freedom = (platform: string): Freedom => platform.startsWith("esp")
  ? { nonfree: ["wifi"], cloud: "none", notes: "ExpressLRS is free software. The Espressif Wi-Fi stack ships as a binary blob. This listing does not audit the radio transceiver or other components." }
  : { cloud: "none", notes: "ExpressLRS is free software. This listing does not audit the bootloader, the radio transceiver or other components." };

/** Minimum version, and the release that removed the target: max_version is exclusive in the Configurator. */
const versionNote = (t: ElrsTarget): string => [
  t.min_version ? `minimum version ${t.min_version}` : "",
  t.max_version ? `removed in ${t.max_version}` : "",
].filter(Boolean).join(", ");

/** What to pick in the Configurator: one entry, or one per band when a handset has several modules. */
export function selection(groupName: string, variants: { productName: string; band: string; t: ElrsTarget }[]): string {
  if (variants.length === 1) {
    const { productName, t } = variants[0];
    const versions = t.min_version
      ? ` Upstream lists ExpressLRS ${t.min_version} as the minimum version${t.max_version ? ` and removed this target in ${t.max_version}` : ""}.`
      : t.max_version ? ` Upstream removed this target in ExpressLRS ${t.max_version}.` : "";
    return `In the ExpressLRS Configurator, select "${groupName}", then "${productName}".${versions}`;
  }
  const entries = variants.map(({ productName, band, t }) => `"${productName}" (${[band, versionNote(t)].filter(Boolean).join(", ")})`);
  return `In the ExpressLRS Configurator, select "${groupName}", then the entry for the module fitted: ${entries.join(" or ")}. These modules are different hardware.`;
}

/**
 * One route per target, with the full upstream list in the notes. Every ESP target lists
 * Wi-Fi. STM32 targets (FrSky R9, ImmersionRC Ghost, early receivers) were not sold with
 * ExpressLRS, so their first installation needs a wired method.
 */
export function installRoute(t: ElrsTarget, role: "tx" | "rx", firmware_constraints: string, guide?: string): InstallRoute {
  const methods = t.upload_methods ?? [];
  const listed = `Upload methods listed upstream for this target: ${methods.map((m) => METHODS[m] ?? m).join(", ")}.`;
  const base = { project: "ExpressLRS", installer: CONFIGURATOR, firmware_constraints };
  const configurator = "Computer with ExpressLRS Configurator";
  const esp = t.platform.startsWith("esp");
  if (esp && methods.includes("wifi")) {
    return { ...base, method: "vendor-upload", guide: guide ?? (role === "tx" ? TX_GUIDE : RX_GUIDE), difficulty: "medium",
      tools: [configurator, "Wi-Fi on the computer or phone"], opens_device: false,
      notes: `Once the device runs ExpressLRS, its own Wi-Fi page accepts a new firmware file. ${listed}` };
  }
  if (esp && methods.includes("betaflight")) {
    return { ...base, method: "other", guide: guide ?? PASSTHROUGH_GUIDE, difficulty: "medium",
      tools: [configurator, "Flight controller running Betaflight, wired to the receiver", "USB cable"],
      notes: `Flashed through the flight controller it is wired to. ${listed}` };
  }
  return { ...base, method: "other", guide: guide ?? (role === "tx" ? TX_GUIDE : RX_GUIDE), difficulty: "hard",
    tools: [configurator, ...(methods.includes("stlink") && !methods.includes("stock") ? ["ST-Link programmer"] : [])],
    notes: `${esp ? "No Wi-Fi update is listed for this target." : "The first installation needs a wired method; follow the upstream guide for this exact hardware."} ${listed}` };
}

interface Entry { key: string; vendorKey: string; groupName: string; role: "tx" | "rx"; band: string; productName: string; t: ElrsTarget }

export function fromTargets(targets: ElrsTargets, ref: string, date = today()): DeviceRecord[] {
  const url = `https://github.com/${REPO}/blob/${ref}/${PATH}`;
  const entries: Entry[] = [];
  for (const [vendorKey, group] of Object.entries(targets)) {
    const groupName = clean(group.name);
    if (NOT_VENDORS.has(vendorKey) || !groupName) continue;
    for (const [groupKey, list] of Object.entries(group)) {
      const g = targetGroup(groupKey);
      if (!g || !list || typeof list !== "object") continue;
      for (const [targetId, t] of Object.entries(list as Record<string, ElrsTarget>)) {
        const productName = clean(t?.product_name);
        if (!productName || !t.firmware || !t.platform || !Array.isArray(t.upload_methods) || !t.upload_methods.length) continue;
        entries.push({ key: `${vendorKey}/${groupKey}/${targetId}`, vendorKey, groupName, ...g, productName, t });
      }
    }
  }
  const keys = new Set(entries.map((e) => e.key));
  // One record per handset (all its bands) and per product; a second role waits for its product.
  const records = new Map<string, Entry[]>();
  for (const e of entries) {
    if (keys.has(SAME_HARDWARE[e.key]?.joins)) continue;
    const handset = HANDSETS[e.key] ?? MODULE_HANDSETS[e.key];
    const group = handset ? `handset:${makeId(...handset)}` : e.key;
    records.set(group, [...(records.get(group) ?? []), e]);
  }
  const out: DeviceRecord[] = [];
  for (const variants of records.values()) {
    const e = variants[0], { t } = e;
    const edgetx = HANDSETS[e.key], moduleOnly = MODULE_HANDSETS[e.key], handset = edgetx ?? moduleOnly;
    const roles = entries.filter((x) => SAME_HARDWARE[x.key]?.joins === e.key);
    const vendor = handset?.[0] ?? VENDORS[e.vendorKey] ?? e.groupName;
    const model = handset?.[1] ?? productModel(e.vendorKey, e.groupName, e.productName);
    const chip = CHIPS[t.platform];
    const firmwares = [...new Set([...variants, ...roles].map((x) => x.t.firmware))];
    const listedAs = `listed in the project's hardware targets as "${e.productName}" (${t.platform}, firmware target ${t.firmware})`;
    const reviewed = "Upstream reviews a design before listing it; this is not an OpenDeviceDB hardware test.";
    const also = roles.map((x) => ` The same hardware is also listed as "${x.productName}" (firmware target ${x.t.firmware}), for use ${SAME_HARDWARE[x.key].use}.`).join("");
    const constraint = `${handset ? "Only for handsets fitted with the ExpressLRS internal module. " : ""}${selection(e.groupName, variants)}`;
    out.push({
      id: makeId(vendor, model),
      vendor,
      model,
      aliases: [...new Set([...variants, ...roles].map((x) => x.productName))],
      category: "radio",
      ...(chip && !handset ? { identifiers: { chips: [chip] } } : {}),
      status: "open-firmware",
      // A handset from EdgeTX keeps its own description; this entry only adds its radio module.
      ...(edgetx ? {} : {
        summary: moduleOnly
          ? `Radio handset with a built-in ExpressLRS ${e.band} transmitter module, ${listedAs}. This entry covers the firmware of that module, not the handset's own firmware. ${reviewed}`
          : `ExpressLRS ${e.band} ${e.role === "tx" ? "transmitter" : "receiver"}, ${listedAs}.${also} ${reviewed}`,
      }),
      projects: [{
        name: `ExpressLRS${handset ? " internal module" : ""} (${firmwares.join(" or ")} target)`,
        url, kind: "firmware", license: LICENSE, official: true, freedom: freedom(t.platform),
      }],
      install: [
        installRoute(t, e.role, constraint),
        ...roles.map((x) => installRoute(x.t, x.role, `For use ${SAME_HARDWARE[x.key].use}. ${selection(x.groupName, [x])}`, SAME_HARDWARE[x.key].guide)),
      ],
      provenance: { sources: ["expresslrs"] },
      updated: date,
    });
  }
  return out;
}

const source: Source = {
  source: "expresslrs",
  name: "ExpressLRS hardware targets",
  url: "https://www.expresslrs.org/",
  license: LICENSE,
  async fetch() {
    const ref = await githubRevision(REPO, BRANCH);
    const targets: ElrsTargets = JSON.parse(await githubRaw(REPO, ref, PATH));
    const records = fromTargets(targets, ref);
    if (records.length < 250) throw new Error(`expresslrs: only ${records.length} vendor products at ${ref}`);
    // Two products must never collapse into one record: finalize() would silently merge them.
    const ids = new Set<string>();
    for (const r of records) {
      if (ids.has(r.id)) throw new Error(`expresslrs: two products map to ${r.id}`);
      ids.add(r.id);
    }
    console.error(`expresslrs ${ref}: ${records.length} products; generic and DIY recipes excluded`);
    return records;
  },
};
export default source;
