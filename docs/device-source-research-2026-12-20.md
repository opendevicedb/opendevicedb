# Four more candidates for batch device imports

Reviewed against [OpenDeviceDB at 9ec2936](https://github.com/opendevicedb/opendevicedb/tree/9ec2936) on December 20. None of the four sources has a registered snapshot at this revision. Counts below describe source entries or identifiers. They should not be added into a forecast of new device pages.

| Priority | Source | Observed volume | ODDB identity screen |
| --- | --- | --- | --- |
| 1 | ExpressLRS hardware targets | 360 targets: 308 from 58 named vendors (208 receivers, 100 transmitter modules) and 52 generic or DIY | 3 exact name hits, all EdgeTX handsets, and 1 false hit |
| 2 | PX4 board definitions | 139 board directories: 111 NuttX flight controllers, 18 CAN peripherals, 10 Linux or simulation targets | 15 directories had a candidate; 11 are boards already imported from Betaflight |
| 3 | libfprint | 264 supported USB IDs across 31 drivers, plus 170 IDs listed as known unsupported | 0 of the 434 IDs are among the catalogue's 6,571 USB IDs |
| 4 | deCONZ device descriptions | 497 device files (481 Gold, 11 Silver, 5 Draft) carrying 1,132 manufacturer and model-ID pairs | 490 files matched an existing record; 7 did not |

## ExpressLRS

Parse the single `targets.json`. It groups targets by vendor, then by radio band and role (`rx_2400`, `tx_900`, `rx_dual` and so on). Every entry has a product name, platform, firmware target, upload methods and minimum firmware version; 25 also have a maximum version. Skip the two non-vendor groups ("Generic targets used as a base" and "DIY devices"), which leaves 308 products with distinct vendor and product names.

Thirteen transmitter entries are named as the internal module of a radio handset, such as the RadioMaster TX16S MK2. The three name hits (BETAFPV LiteRadio 3 Pro, Flysky PA01, Senduwing H17) are handsets too, so the real number is higher. Attach these to the existing EdgeTX handset record as a second firmware project instead of creating a second device. The fourth hit was false: ImmersionRC's "Ghost 2.4GHz TX" matched a phone codename.

Record the upload methods as the source gives them. Across all 360 targets these are Wi-Fi 336, UART 328, Betaflight passthrough 219, EdgeTX 44 and ST-Link 25. All 25 STM32 targets list ST-Link and only one lists Wi-Fi, so they must not inherit the Wi-Fi route of the ESP targets. The repository states that targets go through schematic review and hardware testing before merging. That is the upstream process, not an OpenDeviceDB hardware test. Import identity and the flashing route only, and leave regulatory-domain and output-power settings to the upstream documentation. Repository licence: GPL-3.0. [targets.json](https://github.com/ExpressLRS/targets/blob/04f001af256bb138afd1d28d42dcf92cb1f7d709/targets.json) · [Approval process](https://github.com/ExpressLRS/targets/blob/04f001af256bb138afd1d28d42dcf92cb1f7d709/README.md) · [Licence](https://github.com/ExpressLRS/targets/blob/04f001af256bb138afd1d28d42dcf92cb1f7d709/LICENSE)

## PX4

Board definitions live in `boards/<vendor>/<model>/`. Of the 139 directories, 137 have a `default.px4board` and 128 a `firmware.prototype` with a numeric board ID. The directory names are build slugs (`holybro/kakuteh7v2`), so take product names and support tiers from the documentation instead. Its four lists name 74 boards: 14 Pixhawk standard, 53 manufacturer-supported, 6 experimental and 1 discontinued.

Join each documentation page to a directory through the `make` build target the page gives. Of the 71 distinct pages linked from those lists, 66 name a target that resolves to a board directory. They reach only 58 directories, because several products share one target: the Holybro Pixhawk 6X Pro and CUAV Pixhawk V6X pages both build `px4_fmu-v6x`. Create one record per documented product and record the shared target on each. This is the same distinction as [issue 16](https://github.com/opendevicedb/opendevicedb/issues/16) for Betaflight.

Keep the 18 CAN peripherals (GPS, flow and distance sensors) separate from flight controllers, and exclude the simulation and generic targets (`px4/sitl`, `px4/ros2`, `zephyr/generic`). The Holybro Kakute F7 and H7 boards, Matek H743, SPRacing H7 Extreme, Omnibus F4 SD, AirBrain H743, ARK FPV and AEDROX H7 already exist from Betaflight: enrich those records with PX4 as a second firmware. The hits on `uvify/core` and `cyberx/v10` were false. Pin a release tag for a production snapshot; v1.18.0 was the latest at this check. Source licence: BSD-3-Clause; documentation: CC BY 4.0. [Boards](https://github.com/PX4/PX4-Autopilot/tree/5e6c9a650aff1c8992cd6328a201c24dd2121334/boards) · [Manufacturer-supported list](https://github.com/PX4/PX4-Autopilot/blob/5e6c9a650aff1c8992cd6328a201c24dd2121334/docs/en/flight_controller/autopilot_manufacturer_supported.md) · [Documentation licence](https://github.com/PX4/PX4-Autopilot/blob/5e6c9a650aff1c8992cd6328a201c24dd2121334/docs/LICENSE)

## libfprint

Parse `data/autosuspend.hwdb`, which the project generates from its driver tables. It has one section per driver (31 in total, 264 USB IDs) and a final section of 170 IDs for devices known to be unsupported. No ID appears in both.

These are fingerprint-sensor identifiers, mostly for readers built into laptops. They do not name a retail product, which is the limitation already recorded for the fwupd index in [issue 19](https://github.com/opendevicedb/opendevicedb/issues/19). The useful output is an identifier index for USB detection: "this reader is handled by libfprint driver X" or "this reader is listed as unsupported". Do not create a device page per ID. Each driver's `full_name` gives a sensor-family label, such as "Validity VFS5011". A few ID-table comments name a host product, such as a Lenovo fingerprint keyboard. Treat those as leads to check, not as structured data.

A listed ID means the driver claims the device. It does not establish that enrolment and matching work on a given laptop. SPI readers are matched by other means and are not in this file. File licence: LGPL-2.1-or-later. [Identifier list](https://gitlab.freedesktop.org/libfprint/libfprint/-/blob/e7d5dff00aec813df43ed8d13dcd5b5e6ee1ca9b/data/autosuspend.hwdb) · [Drivers](https://gitlab.freedesktop.org/libfprint/libfprint/-/tree/e7d5dff00aec813df43ed8d13dcd5b5e6ee1ca9b/libfprint/drivers)

## deCONZ

Parse `devices/<vendor>/*.json` and skip `devices/generic/`, which holds shared building blocks. Each file gives a vendor, product name, support status and one or more manufacturer and model-ID pairs; 153 files list several. Manufacturer names can be macros such as `$MF_IKEA`, resolved through `generic/constants.json`.

Almost everything is already in the catalogue through Zigbee2MQTT, so this source enriches existing pages with a second integration and its Gold, Silver or Draft status. It adds few devices. The seven files without a match include the Aqara T1 cube, a Sunricher push-button coupler, the Philips Hue bridge and a frient motion sensor.

The join needs care. For 309 files a model ID matches exactly one existing record, and for 77 it matches two to five. For 102 files the only matching IDs are shared by more than five records, typically generic Tuya IDs such as `TS0601`. Join those on the manufacturer name as well, and leave them unmerged when it does not settle the identity. Repository licence: BSD-3-Clause. [Device files](https://github.com/dresden-elektronik/deconz-rest-plugin/tree/23fcd7679c5e7d04a537e6d82621f6fb3808e3ad/devices) · [IKEA Vindstyrka example](https://github.com/dresden-elektronik/deconz-rest-plugin/blob/23fcd7679c5e7d04a537e6d82621f6fb3808e3ad/devices/ikea/vindstyrka_air_quality_sensor.json) · [Licence](https://github.com/dresden-elektronik/deconz-rest-plugin/blob/23fcd7679c5e7d04a537e6d82621f6fb3808e3ad/LICENSE.txt)

## Reconciliation before implementation

The screen used the same normalization as the December 7 assessment: lowercase, Unicode NFKD and alphanumerics only, compared against the model, vendor plus model, aliases and ID of all 32,632 curated and imported records. ExpressLRS names were also compared with the band and RX/TX suffix removed. PX4 used the directory slug with and without its vendor and version suffix. libfprint compared USB IDs. deCONZ compared Zigbee model IDs, product names and the model number in brackets.

Use the hits as review candidates. The screen misses alternative spellings: an ExpressLRS internal module and its EdgeTX handset rarely share an exact name, so the 13 internal modules need a manual mapping. It also conflates short names, as the three false hits show.

Suggested order: ExpressLRS first, as it is one clean file with product-level names and almost no overlap. PX4 second, once the documentation join is written. libfprint as a detection index and deCONZ as enrichment can follow separately. This assessment added no device snapshots, contacted no project and makes no hardware-test claim.
