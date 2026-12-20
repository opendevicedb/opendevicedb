---
title: "ExpressLRS receivers and transmitter modules join OpenDeviceDB"
date: 2026-12-20T09:30:00Z
summary: "The ExpressLRS hardware list adds 271 radio-control devices and links 30 radio handsets to their internal module. OpenDeviceDB now covers 32,904 devices across 48 import sources."
tags: [data]
---

If you fly or drive with an ExpressLRS radio link, you can now look up your receiver or transmitter module by the name it is sold under. Each entry gives the firmware target to select in the ExpressLRS Configurator, the update methods the project lists for that hardware, and the oldest firmware version that supports it.

| Browse the catalog | Models | What you can look up |
| --- | ---: | --- |
| [ExpressLRS](/devices/?source=expresslrs) | 301 | The firmware target, update methods and supported versions for receivers, transmitter modules and handsets from 58 vendors |

Of the 301 entries, 208 are receivers and 57 are standalone transmitter modules. The other 36 are radio handsets with a built-in ExpressLRS module. Thirty of them were already in the directory through EdgeTX, such as the RadioMaster TX16S or the Jumper T20. Their pages now list ExpressLRS as a second firmware next to EdgeTX, for units fitted with that module. The other six, such as the RadioMaster T8L, are new entries that cover the firmware of the module only.

Most of these devices update through their own Wi-Fi page. A few older ones built on STM32 chips, such as the FrSky R9 modules, need a wired method the first time, and ExpressLRS 4 no longer supports them. Their entries say so. The list is the hardware the ExpressLRS project has reviewed and accepted. We have not tested these devices ourselves, and each entry links to the upstream revision used for the import.

Also new this week: an [unbranded Wi-Fi infrared bridge](/devices/unbranded/ir-bridge-tywe3s/) built on a Tuya TYWE3S module, contributed by [zx97](https://github.com/zx97) with photos of the board. The contributor reports ESPHome working on one unit, including infrared control from Home Assistant.

*Updated on December 20: the internal modules of Jumper handsets first appeared as separate entries. They now sit on the handset pages, and the figures above were adjusted.*
