# OKF fixture bundle

`acme_retail/` holds the Markdown files of the `bundles/acme_retail` example bundle of the Open
Knowledge Format, copied unchanged from
`github.com/open-knowledge-format/open-knowledge-format` at commit
`527e81aff55992be21507e97004286789126f88c` (OKF v0.3). Its non-Markdown files (`viz.html`,
`attesters/sql_equality.py`) are left out: the indexer reads `.md` only.

Copyright the Open Knowledge Format authors, licensed under the Apache License 2.0.

`IndexerService.spec.ts` serves it under a content root to check the `layout: OKF_V0_3` consumer rules,
and `GitSourceAdapter.spec.ts` to check the adapter reads it as it is. Cases the bundle lacks (a
dot-folder, a file without `type`) are added in those specs, not here, so this folder stays a
faithful copy.
