// ExpressLRS radio-control receivers and transmitter modules, from targets.json in
// github.com/ExpressLRS/targets (GPL-3.0), read at an immutable revision. That file is the
// list the ExpressLRS Configurator offers firmware for.
//
// Each entry is a product a vendor had approved upstream. The two groups that are not
// vendors ("Generic targets used as a base", "DIY devices") are build recipes, not products,
// and are skipped. A transmitter built into a radio handset already in the catalogue through
// EdgeTX is attached to that handset (HANDSETS) instead of becoming a second device.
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
 * "<vendor key>/<band group>/<target id>" → the handset's vendor and model. Only entries
 * whose upstream name says "Internal"/"Int" or equals the handset model are listed; the
 * Jumper AION targets and handsets absent from EdgeTX stay separate records.
 */
export const HANDSETS: Record<string, [vendor: string, model: string]> = {
  "betafpv/tx_2400/literadio3": ["BETAFPV", "LiteRadio 3 Pro"],
  "flysky/tx_2400/pa01": ["Flysky", "PA01"],
  "helloradio/tx_2400/v14": ["HelloRadioSky", "V14"],
  "helloradio/tx_2400/v16": ["HelloRadioSky", "V16"],
  "helloradio/tx_dual/v12": ["HelloRadioSky", "V12"],
  "helloradio/tx_dual/v15": ["HelloRadioSky", "V15"],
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

/**
 * One route per target, with the full upstream list in the notes. Every ESP target lists
 * Wi-Fi. STM32 targets (FrSky R9, ImmersionRC Ghost, early receivers) were not sold with
 * ExpressLRS, so their first installation needs a wired method.
 */
export function installRoute(t: ElrsTarget, role: "tx" | "rx", selection: string, handset: boolean): InstallRoute {
  const methods = t.upload_methods ?? [];
  const listed = `Upload methods listed upstream for this target: ${methods.map((m) => METHODS[m] ?? m).join(", ")}.`;
  const versions = t.min_version ? ` Upstream lists ExpressLRS ${t.min_version} as the minimum version${t.max_version ? ` and ${t.max_version} as the maximum` : ""}.` : "";
  const firmware_constraints = `${handset ? "Only for handsets fitted with the ExpressLRS internal module. " : ""}In the ExpressLRS Configurator, select ${selection}.${versions}`;
  const base = { project: "ExpressLRS", installer: CONFIGURATOR, firmware_constraints };
  const configurator = "Computer with ExpressLRS Configurator";
  const esp = t.platform.startsWith("esp");
  if (esp && methods.includes("wifi")) {
    return { ...base, method: "vendor-upload", guide: role === "tx" ? TX_GUIDE : RX_GUIDE, difficulty: "medium",
      tools: [configurator, "Wi-Fi on the computer or phone"], opens_device: false,
      notes: `Once the device runs ExpressLRS, its own Wi-Fi page accepts a new firmware file. ${listed}` };
  }
  if (esp && methods.includes("betaflight")) {
    return { ...base, method: "other", guide: PASSTHROUGH_GUIDE, difficulty: "medium",
      tools: [configurator, "Flight controller running Betaflight, wired to the receiver", "USB cable"],
      notes: `Flashed through the flight controller it is wired to. ${listed}` };
  }
  return { ...base, method: "other", guide: role === "tx" ? TX_GUIDE : RX_GUIDE, difficulty: "hard",
    tools: [configurator, ...(methods.includes("stlink") && !methods.includes("stock") ? ["ST-Link programmer"] : [])],
    notes: `${esp ? "No Wi-Fi update is listed for this target." : "The first installation needs a wired method; follow the upstream guide for this exact hardware."} ${listed}` };
}

export function fromTargets(targets: ElrsTargets, ref: string, date = today()): DeviceRecord[] {
  const url = `https://github.com/${REPO}/blob/${ref}/${PATH}`;
  const out: DeviceRecord[] = [];
  for (const [vendorKey, group] of Object.entries(targets)) {
    const groupName = clean(group.name);
    if (NOT_VENDORS.has(vendorKey) || !groupName) continue;
    for (const [groupKey, entries] of Object.entries(group)) {
      const g = targetGroup(groupKey);
      if (!g || !entries || typeof entries !== "object") continue;
      for (const [targetId, t] of Object.entries(entries as Record<string, ElrsTarget>)) {
        const productName = clean(t?.product_name);
        if (!productName || !t.firmware || !t.platform || !Array.isArray(t.upload_methods) || !t.upload_methods.length) continue;
        const handset = HANDSETS[`${vendorKey}/${groupKey}/${targetId}`];
        const vendor = handset?.[0] ?? VENDORS[vendorKey] ?? groupName;
        const model = handset?.[1] ?? productModel(vendorKey, groupName, productName);
        const role = g.role === "tx" ? "transmitter" : "receiver";
        const chip = CHIPS[t.platform];
        out.push({
          id: makeId(vendor, model),
          vendor,
          model,
          aliases: [productName],
          category: "radio",
          ...(chip && !handset ? { identifiers: { chips: [chip] } } : {}),
          status: "open-firmware",
          // A handset keeps its own description; this entry only adds its radio module.
          ...(handset ? {} : {
            summary: `ExpressLRS ${g.band} ${role}, listed in the project's hardware targets as "${productName}" (${t.platform}, firmware target ${t.firmware}). Upstream reviews a design before listing it; this is not an OpenDeviceDB hardware test.`,
          }),
          projects: [{
            name: `ExpressLRS${handset ? " internal module" : ""} (${t.firmware} target)`,
            url, kind: "firmware", license: LICENSE, official: true, freedom: freedom(t.platform),
          }],
          install: [installRoute(t, g.role, `"${groupName}", then "${productName}"`, !!handset)],
          provenance: { sources: ["expresslrs"] },
          updated: date,
        });
      }
    }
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
    if (records.length < 250) throw new Error(`expresslrs: only ${records.length} vendor targets at ${ref}`);
    // Two targets must never collapse into one record: finalize() would silently merge them.
    const ids = new Set<string>();
    for (const r of records) {
      if (ids.has(r.id)) throw new Error(`expresslrs: two targets map to ${r.id}`);
      ids.add(r.id);
    }
    console.error(`expresslrs ${ref}: ${records.length} vendor targets; generic and DIY recipes excluded`);
    return records;
  },
};
export default source;
