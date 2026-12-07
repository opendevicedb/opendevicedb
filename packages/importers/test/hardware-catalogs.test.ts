import test from "node:test";
import assert from "node:assert/strict";
import {tinkerDevice} from "../src/sources/tinkerforge.ts";
import {mixxxMapping} from "../src/sources/mixxx.ts";
import {platformBoard} from "../src/sources/platformio-ststm32.ts";
import {espBoards} from "../src/sources/esp-bsp.ts";

test("Tinkerforge preserves generations and lifecycle, excluding unreleased definitions",()=>{
  const config="# CC0 1.0\ncom = {\n"+Object.entries({manufacturer:"'Tinkerforge'",category:"'Bricklet'",display_name:"'Temperature 2.0'",device_identifier:"2113",released:"True",documented:"True",discontinued:"True"}).map(([k,v])=>`    '${k}': ${v},`).join("\n")+"\n}";
  const device=tinkerDevice("configs/bricklet_temperature_v2_config.py",config);
  assert.equal(device?.model,"Temperature Bricklet 2.0");
  assert.match(device!.summary!,/discontinued/);
  assert.equal(tinkerDevice("unused",config.replace("'released': True","'released': False")),null);
});
test("Mixxx channel variants share one model and retain distinct mapping URLs",()=>{
  const xml="<info><manual>american_audio_radius_2000</manual></info>";
  const a=mixxxMapping("CH1.midi.xml",xml)!, b=mixxxMapping("CH2.midi.xml",xml)!;
  assert.equal(a.id,b.id);
  assert.notEqual(a.projects![0].url,b.projects![0].url);
  assert.equal(mixxxMapping("Dummy.hid.xml","<info/>"),null);
});
test("PlatformIO excludes generic targets and ambiguous Aerocore2 definition",()=>{
  const board=JSON.stringify({name:"96Boards Neonkey",vendor:"96Boards"});
  assert.equal(platformBoard("boards/b96b_aerocore2.json",board),null);
  assert.equal(platformBoard("boards/generic_x.json",board),null);
  assert.equal(platformBoard("boards/b96b_neonkey.json",board)?.model,"Neonkey");
});
test("ESP-BSP keeps legacy boards separate from generic examples",()=>{
  const rows=espBoards("<!-- START_SUPPORTED_BOARDS -->\n| [Generic BSP](bsp/esp_bsp_generic) | - | Button | img |\n### Deprecated Boards\n| [ESP-BOX](bsp/esp-box) | esp32s3 | :pager: LCD <br/>:speaker: Audio | img |\n<!-- END_SUPPORTED_BOARDS -->");
  assert.equal(rows.length,1);assert.equal(rows[0].deprecated,true);assert.deepEqual(rows[0].features,["LCD","Audio"]);
});
