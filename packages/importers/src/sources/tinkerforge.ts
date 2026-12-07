import { makeId, today, type DeviceRecord } from "@opendevicedb/core";
import type { Source } from "../lib.ts";
import { definitions, blob } from "./board-catalog.ts";

const repo = "Tinkerforge/generators", ref = "6ce06e3239cf1a992e5c81b6d449b8fceb13122e";
export function tinkerDevice(path: string, text: string): DeviceRecord | null {
  // Only literal first-level entries of the initial com dictionary. Never import Python.
  const config = /^com = \{\r?\n([\s\S]*?)^\}/m.exec(text)?.[1];
  if (!config || !text.slice(0,500).includes("CC0 1.0")) return null;
  const fields = Object.fromEntries(Array.from(config.matchAll(/^    '([a-z_]+)': (?:'([^'\n]+)'|(True|False|-?\d+)),?\s*$/gm),
    m => [m[1], m[2] ?? m[3]]));
  const { manufacturer: vendor, display_name: label, category, device_identifier: identifier } = fields;
  if (fields.released !== "True" || fields.documented !== "True" || vendor !== "Tinkerforge" ||
    !label || !["Brick", "Bricklet"].includes(category) || !(Number(identifier) > 0)) return null;
  const generation = /^(.*) (\d+\.\d+)$/.exec(label);
  const model = generation ? `${generation[1]} ${category} ${generation[2]}` : `${label} ${category}`;
  return { id: makeId(vendor,model), vendor, model, category: category === "Brick" ? "single-board" : "peripheral", status:"controllable",
    summary:`Tinkerforge publishes the communication API for this ${category} under device identifier ${identifier}.${fields.discontinued === "True" ? " The manufacturer marks this model discontinued." : ""}`,
    projects:[{name:"Tinkerforge communication definition",kind:"protocol-doc",url:blob(repo,ref,path),license:"CC0-1.0",official:true}],
    provenance:{sources:["tinkerforge"]}, updated:today() };
}
export default {source:"tinkerforge",name:"Tinkerforge communication definitions",url:"https://github.com/"+repo,license:"CC0-1.0",
  fetch:()=>definitions(repo,ref,/^configs\/(?:brick|bricklet)_\w+_config\.py$/,tinkerDevice)} satisfies Source;
