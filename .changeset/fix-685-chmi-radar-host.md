---
"interactive-map-feeder-api": patch
---

The radar image route answered `502` because `intranet.chmi.cz` no longer resolves: set `externalApis.CHMI_PORTAL.baseURL` to `https://produkty.chmi.cz` in the deployment's configuration.
