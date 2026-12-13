import YAML from "yaml";
import {makeId,today,type DeviceRecord} from "@opendevicedb/core";
import {githubRaw,mapLimit,type Source} from "../lib.ts";
import {blob} from "./board-catalog.ts";
const repo="espressif/esp-bsp",ref="658b037c76e34661f87e3b9789edf15e367644eb";
const boardIds:Record<string,string>={
  "m5_atom_s3": "m5stack/atoms3",
  "m5dial": "m5stack/dial",
  "m5stack_core_2": "m5stack/m5core2",
  "esp32_s3_lcd_ev_board": "espressif/espressif-esp32-s3-lcd-ev-board"
};
export function espBoards(readme:string){
  const section=readme.split("<!-- START_SUPPORTED_BOARDS -->")[1]?.split("<!-- END_SUPPORTED_BOARDS -->")[0];
  if(!section)throw Error("Missing ESP-BSP board table");
  const [current,deprecated=""]=section.split("### Deprecated Boards");
  return [current,deprecated].flatMap((table,i)=>Array.from(table.matchAll(/^\| \[([^\]]+)\]\(bsp\/([\w-]+)\) \| ([^|]+) \| ([^|]+) \|/gm),
    m=>({label:m[1],slug:m[2],chip:m[3].trim(),features:m[4].split(/<br\s*\/?>/i).map(s=>s.replace(/:[a-z_0-9]+:/g,"").trim()).filter(Boolean),deprecated:i===1}))).filter(row=>!["esp_bsp_devkit","esp_bsp_generic"].includes(row.slug));
}
export default {source:"esp-bsp",name:"Espressif board support packages",url:"https://github.com/"+repo,license:"Apache-2.0",
  async fetch(){const boards=espBoards(await githubRaw(repo,ref,"README.md"));
    if(!boards.length)throw Error("Empty ESP-BSP table");
    return mapLimit(boards,6,async b=>{
      const path=`bsp/${b.slug}/idf_component.yml`,manifest=YAML.parse(await githubRaw(repo,ref,path));
      const vendor=b.slug.startsWith("m5")?"M5Stack":"Espressif",model=b.label.replace(/^M5Stack /,"");
      const constraint=manifest.dependencies?.idf;
      return {id:boardIds[b.slug]??makeId(vendor,model),vendor,model,category:"single-board",status:"partial-protocol",
        summary:`Espressif lists a board support package for the ${b.label} (${b.chip}). Documented peripherals: ${b.features.join(", ")}.${typeof constraint==="string"?" ESP-IDF requirement: "+constraint+".":""}${b.deprecated?" Upstream marks this board deprecated.":""}`,
        projects:[{name:"ESP-BSP",url:blob(repo,ref,path),kind:"sdk",license:"Apache-2.0"}],provenance:{sources:["esp-bsp"]},updated:today()} satisfies DeviceRecord;
    });}} satisfies Source;
