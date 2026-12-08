---
type: guide
component: knowledge-base-api
description: How to lay out a git repository so knowledge-base-api can index it as one knowledge base.
tags: [knowledge-base, git]
---

# Building a knowledge base

A knowledge base is one git repository. This page covers what goes in it. Registering it with the
API is the *Adding a git knowledge base* section of the [README](../README.md); every key is in
[CONFIGURATION.md](../CONFIGURATION.md).

```mermaid
flowchart TB
    REPO["Knowledge base repo"] --> C["content/: notes, indexed and writable"]
    REPO --> M["mirror/: optional, copies of other repos' docs, indexed, read-only"]
    REPO --> R[".ok/: rules for frontmatter, not indexed"]
    REPO --> D["README.md: conventions for writers, not indexed"]
```

## Layout

```text
my-knowledge-base/
├── content/            # your notes, any folders inside; the only place writes go
├── mirror/             # optional: read-only copies of other repos' docs
├── .ok/
│   ├── config.yml      # optional: the frontmatter rules
│   └── schemas/        # the JSON Schemas config.yml names
├── README.md           # the conventions: what goes where, what each note carries
└── .gitignore
```

Only the content folder and the mirror folder are indexed. The folder names are yours: the API
learns them from `git.contentRoot` and `git.mirrorRoot`.

## Content

- **Notes are markdown** (`.md`), with optional YAML frontmatter at the top.
- **Any folder structure.** Nothing about folder names is built into the API.
- **Writes land only here**: any `.md` path under the content folder, at any depth.

## Conventions: README.md

Assistants read this file before they write (`conventionsPath`, served by `GET /conventions`). Say:

- which folders exist and what goes in each;
- how files are named;
- what frontmatter each kind of note carries.

It describes the rules; it does not enforce them. Enforcement is the next section.

## Rules: .ok/config.yml

Optional, recommended. Maps JSON Schemas to folders; the frontmatter of every note in scope must
validate. A write that breaks them is refused. A hand push that breaks them is still indexed, and
the finding is logged.

```yaml
content:
  dir: content
contentRules:
  frontmatter:
    enabled: true                 # off by default
    schemas:
      - file: .ok/schemas/note.schema.json
        appliesTo: "notes/**"     # path inside content/, without .md
        enabled: true
```

A schema, e.g. `.ok/schemas/note.schema.json`:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["type", "date"],
  "properties": {
    "type": { "enum": ["decision", "note"] },
    "date": { "type": "string", "format": "date" }
  }
}
```

Schemas are compiled strictly: a keyword the validator would skip is an error. A mistake in the
rules never stops indexing; `GET /status` lists it under `rules.errors`. The same files drive
validation in OpenKnowledge, so a repo edited there follows the same rules.

## OKF layout (optional)

To follow [OKF v0.3](https://github.com/open-knowledge-format/open-knowledge-format), make the
content folder an OKF bundle and set `layout: OKF_V0_3`. Files named `index.md` or `log.md`, and
anything starting with `.`, inside it are then not indexed.

## Mirror (optional)

A folder of read-only copies of other repositories' docs, so assistants know them without access
to the code. The API only reads it and refuses writes there; something else fills it. One way: a
CI workflow in the knowledge base repo that copies the chosen docs into `mirror/<repo>/`, started
by those repos when their docs change, and nightly as a safety net. Never edit it by hand.

## .gitignore

```text
**/.ok/local/
**/.ok/worktrees/
.DS_Store
```
