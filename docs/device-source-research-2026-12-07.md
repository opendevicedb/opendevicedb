# Four candidates for batch device imports

Reviewed against [OpenDeviceDB at 46f3061](https://github.com/opendevicedb/opendevicedb/tree/46f3061b2815161ef10e36bed79be338a72aa96f) on December 7. None of the four feeds has a registered snapshot at this revision. Counts below describe source files, eligible hardware identifiers or mapping groups. They should not be added into a forecast of new device pages.

| Priority | Source | Observed volume | ODDB identity screen |
| --- | --- | --- | --- |
| 1 | Tinkerforge binding-generator configs | 148 eligible hardware IDs in 161 Brick/Bricklet definitions | 0 exact normalized product-label hits |
| 2 | Mixxx controller mappings | 164 XML mappings, including 137 with a manual key shared across 123 distinct keys | 0 exact normalized mapping-name/manual-key hits |
| 3 | PlatformIO ST STM32 | 297 board JSON files, including 68 with a generic-prefixed target name | 9 files had a candidate match |
| 4 | Espressif ESP-BSP | 27 component manifests and 27 overview rows, including 2 generic entries and 4 deprecated boards | 8 rows had a candidate match |

## Tinkerforge

Parse the literal top-level fields of the Python `com` dictionary in `configs/{brick,bricklet}_*_config.py` using an AST, without executing the generator. Require released and documented flags, a manufacturer, display name, numeric device identifier and a CC0 1.0 file notice. All 148 qualifying definitions had distinct identifiers. Of these, 45 explicitly mark the device discontinued. Preserve those historical models and label their lifecycle. Keep the numeric ID scoped to the Tinkerforge protocol. Build a human-readable label from the category and display name, preserving generations. For example, Temperature Bricklet 2.0 uses ID 2113. A Bricklet's connection to its host is a separate question from how the host connects to the PC. [Definitions](https://github.com/Tinkerforge/generators/tree/6ce06e3239cf1a992e5c81b6d449b8fceb13122e/configs) · [Temperature example and file licence](https://github.com/Tinkerforge/generators/blob/6ce06e3239cf1a992e5c81b6d449b8fceb13122e/configs/bricklet_temperature_v2_config.py)

## Mixxx

Parse `res/controllers/*.{midi,hid,bulk}.xml`. The checkout contains 144 MIDI, 18 HID and 2 bulk mappings. Group by the manual page key where present, then check the hardware identity against that page. Some controllers have alternate channel mappings (American Audio RADIUS 2000 CH1/CH2). Quarantine the 27 files without a manual key for review and exclude virtual or dummy targets. Record support as a mapping in the corresponding Mixxx version, retaining transport and mapping variants. The repository licence identifies GPL-2.0-or-later for Mixxx. Use original factual summaries with upstream links and avoid copying artwork or mapping code into device records. For a production snapshot, prefer a release tag to this inspected development revision. [Mappings](https://github.com/mixxxdj/mixxx/tree/b4c56cd08cabbdab3662178ce5eac29dcd35ee02/res/controllers) · [Pioneer DDJ-400 example](https://github.com/mixxxdj/mixxx/blob/b4c56cd08cabbdab3662178ce5eac29dcd35ee02/res/controllers/Pioneer-DDJ-400.midi.xml) · [Licence](https://github.com/mixxxdj/mixxx/blob/b4c56cd08cabbdab3662178ce5eac29dcd35ee02/LICENSE)

## PlatformIO ST STM32

Parse the Apache-2.0 platform's `boards/*.json`. Preserve target slug, vendor, display name, upstream URL and framework list. The 297 targets have 294 distinct normalized names. Excluding the 68 generic-prefixed filenames leaves 229 targets for further hardware identification. Check for bare MCUs, memory configurations and board revisions under other filenames. Use a documented board support or development SDK route. A build target alone does not establish a ready-to-flash end-user image. The Nucleo F401RE definition illustrates the board, MCU, frameworks and upload fields. Check candidate matches against CircuitPython and other board sources before creating pages. [Definitions](https://github.com/platformio/platform-ststm32/tree/7ea237aae13a4fe56286adb6bb32aa0caa3b34fa/boards) · [Nucleo F401RE](https://github.com/platformio/platform-ststm32/blob/7ea237aae13a4fe56286adb6bb32aa0caa3b34fa/boards/nucleo_f401re.json) · [Licence](https://github.com/platformio/platform-ststm32/blob/7ea237aae13a4fe56286adb6bb32aa0caa3b34fa/LICENSE)

## Espressif ESP-BSP

Join the supported/deprecated overview tables to `bsp/<slug>/idf_component.yml`. Skip DevKit BSP and Generic BSP, leaving 21 current named board rows and 4 deprecated rows. Use the listed board manufacturer, including M5Stack. Record the board support package, documented peripherals and ESP-IDF constraints, checking each component's own manifest when implementing. The overview declares Apache-2.0 for original source code. Review collisions before merging. For example, M5Stack Core2 produced two ODDB candidate IDs, and the generic ESP-WROVER-KIT name matched a revision-specific record. [Board list and licensing statement](https://github.com/espressif/esp-bsp/blob/658b037c76e34661f87e3b9789edf15e367644eb/README.md) · [ESP32-S3-EYE manifest](https://github.com/espressif/esp-bsp/blob/658b037c76e34661f87e3b9789edf15e367644eb/bsp/esp32_s3_eye/idf_component.yml)

## Reconciliation before implementation

The screen covered the model, vendor plus model, aliases and normalized ID in all curated YAML and imported JSON records. Normalization used lowercase, Unicode NFKD and alphanumerics only. For Tinkerforge, compare category plus display name in either order, with and without manufacturer. For Mixxx, compare the XML display name and manual key. For PlatformIO, compare filename stem, display name and vendor plus name. For ESP-BSP, compare board label, component slug and Espressif plus label.

Use those hits as review candidates. The screen can miss alternative spellings and can conflate revisions. Start with the Tinkerforge generation and discontinued cases as fixtures. Before enabling scheduled imports, review a sample against manufacturer product pages, run the existing importer and schema checks, and report new normalized identities separately from enriched existing records. This assessment added no device snapshots or hardware-test claims.
