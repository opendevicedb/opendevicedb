# Z-Wave JS configuration evidence

A device record can include `zwave_js_configs`, one entry per matching upstream config. The importer attaches its source permalink, manufacturer ID, product type/ID pairs, and the firmware bounds declared by that file. Missing bounds remain unknown. Same-label configurations can appear together without losing their individual fingerprints or ranges.

Each inline `$if` expression is stored literally with its JSON Pointer. These expressions describe upstream configuration fields, not necessarily hardware revisions. The importer does not evaluate them or expand upstream template imports. Use the pinned upstream file to check an exact unit's applicability; neither a catalog label nor an installation link is proof of a match.

The upstream [configuration format](https://github.com/zwave-js/zwave-js/blob/master/docs/config-files/file-format.md) and [Zooz's ZEN72 change log](https://www.support.getzooz.com/kb/article/849-zen72-dimmer-change-log/) show why the source and firmware details matter. To regenerate the catalog snapshot, run `npm run import -- zwave-js`, then `npm run validate`.
