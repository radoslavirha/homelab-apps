---
"knowledge-base-api": minor
---

Each index run reads the knowledge base's rules from its repository at the indexed commit — `.ok/config.yml` (`contentRules.frontmatter`) and the JSON Schema files it names — once per commit; `GET /status` shows them per knowledge base (`rules`: commit, mappings with their globs and whether each schema loaded, errors). A missing config means no rules; a broken one is reported and logged, and the run goes on. Documents are not validated yet.
