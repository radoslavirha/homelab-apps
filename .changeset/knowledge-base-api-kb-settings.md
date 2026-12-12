---
"knowledge-base-api": minor
---

A knowledge base's repository declares the settings of its content: `kb.yaml` (`contentType`, `layout: OKF`, `conventionsPath`, `contentRoot`, `mirror.root`, `exclude`, `extensions`) and `.ok/config.yml` `content.dir`. The API config is the fallback and `git.contentRoot` is now optional. A `content.dir` that differs from `git.contentRoot` no longer fails the index run.
