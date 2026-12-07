// The stable distribution includes multiple mappings per controller. Use reviewed
// manual-page identities; presets with no model-level attribution stay out.
import { makeId,today,type DeviceRecord } from "@opendevicedb/core";
import type { Source } from "../lib.ts";
import {definitions,blob} from "./board-catalog.ts";
import identities from "./mixxx-models.json" with {type:"json"};
const repo="mixxxdj/mixxx",ref="3ebac449e7e5fe2a0186596657696e87ce8b0e56";
export function mixxxMapping(path:string,xml:string):DeviceRecord|null{
  const info=/<info>([\s\S]*?)<\/info>/.exec(xml)?.[1]??"";
  const manual=/<manual>\s*(?:https:\/\/manual\.mixxx\.org\/latest\/en\/hardware\/controllers\/)?([\w-]+)\s*<\/manual>/.exec(info)?.[1];
  if(!manual||!Object.hasOwn(identities,manual))return null;
  const [vendor,model]=(identities as Record<string,string[]>)[manual];
  const file=path.split("/").at(-1)!;
  return {id:makeId(vendor,model),vendor,model,category:"audio",status:"partial-protocol",
    summary:`Mixxx 2.5.6 includes a controller mapping for the ${vendor} ${model}. See the upstream mapping for supported controls and modes.`,
    projects:[{name:`Mixxx (${file})`,url:blob(repo,ref,path),kind:"integration",license:"GPL-2.0-or-later"}],
    provenance:{sources:["mixxx"]},updated:today()};
}
export default {source:"mixxx",name:"Mixxx DJ controller mappings",url:"https://github.com/"+repo,license:"GPL-2.0-or-later",
  fetch:()=>definitions(repo,ref,/^res\/controllers\/[^/]+\.(midi|hid|bulk)\.xml$/,mixxxMapping)} satisfies Source;
