import { makeId,today,type DeviceRecord } from "@opendevicedb/core";
import {clean,type Source} from "../lib.ts";
import {definitions,blob} from "./board-catalog.ts";
const repo="platformio/platform-ststm32", ref="7ea237aae13a4fe56286adb6bb32aa0caa3b34fa";
const vendors:Record<string,string>={ST:"STMicroelectronics",SeeedStudio:"Seeed Studio",BluesWireless:"Blues",LilyGo:"LILYGO","Big Tree Tech":"BIGTREETECH"};
export function platformBoard(path:string,text:string):DeviceRecord|null {
  const d=JSON.parse(text),target=path.slice(7,-5), name=clean(d.name),vendor=vendors[d.vendor]??clean(d.vendor);
  if(!vendor||!name||vendor==="Generic"||/^generic/i.test(target)||target==="b96b_aerocore2") return null;
  // Upstream Aerocore2 currently repeats the Neonkey identity. Avoid conflating them.
  const model=name.toLowerCase().startsWith(d.vendor.toLowerCase()+" ")?name.slice(d.vendor.length+1):name;
  const mcu=clean(d.build?.mcu), frameworks=(d.frameworks??[]).join(", ");
  return {id:boardIds[target]??makeId(vendor,model),vendor,model,aliases:[target],category:"single-board",status:"partial-protocol",
    summary:`PlatformIO defines the ${target} development target for this board${mcu?" ("+mcu+")":""}.${frameworks?" Listed frameworks: "+frameworks+".":""}`,
    projects:[{name:`PlatformIO board definition (${target})`,url:blob(repo,ref,path),license:"Apache-2.0",kind:"sdk"}],
    provenance:{sources:["platformio-ststm32"]},updated:today()};
}
const boardIds:Record<string,string>={
  "nucleo_h563zi": "stmicroelectronics/nucleoh563zi",
  "nucleo_f767zi": "stmicroelectronics/nucleo-stm32f767",
  "nucleo_f746zg": "stmicroelectronics/nucleo-stm32f746",
  "nucleo_h743zi": "stmicroelectronics/nucleo-stm32h743",
  "disco_f746ng": "stmicroelectronics/st-stm32f746g-discovery"
};
export default {source:"platformio-ststm32",name:"PlatformIO ST STM32 board definitions",url:"https://github.com/"+repo,license:"Apache-2.0",
  fetch:()=>definitions(repo,ref,/^boards\/[^/]+\.json$/,platformBoard)} satisfies Source;
