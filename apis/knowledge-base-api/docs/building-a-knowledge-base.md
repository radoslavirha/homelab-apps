---
type: guide
description: How to lay out a git repository so knowledge-base-api can index it as one knowledge base.
tags: [knowledge-base, git]
---

# Building a knowledge base

A knowledge base is one git repository. This page covers what goes in it. One file is required:
`kb.yaml`, with the knowledge base's id and the settings of its content. Registering it with the
API is the *Adding a git knowledge base* section of the [README](../README.md); every key is in
[CONFIGURATION.md](../CONFIGURATION.md).

```mermaid
flowchart TB
    REPO["Knowledge base repo"] --> Y["kb.yaml: id and settings, required, not indexed"]
    REPO --> C["content/: notes, indexed and writable"]
    REPO --> M["mirror/: optional, copies of other repos' docs, indexed, read-only"]
    REPO --> R[".ok/: rules for frontmatter, not indexed"]
    REPO --> D["README.md: conventions for writers, not indexed"]
```

## Layout

```text
my-knowledge-base/
├── kb.yaml             # required: the id and the settings of this knowledge base
├── content/            # your notes, any folders inside; the only place writes go
├── mirror/             # optional: read-only copies of other repos' docs
├── .ok/
│   ├── config.yml      # optional: the frontmatter rules
│   └── schemas/        # the JSON Schemas config.yml names
├── README.md           # the conventions: what goes where, what each note carries
└── .gitignore
```

Only the content folder and the mirror folder are indexed. The folder names are yours: the API
learns them from `.ok/config.yml` `content.dir` and from `kb.yaml` (*Settings*). Files named
`_history.md` are never indexed, and neither is anything in the *Skills* folder.

## kb.yaml

Required, at the repository root, under exactly this name. Only the id is required:

```yaml
id: my-knowledge-base
```

- **The id is what a link to this knowledge base names** (`kb:<id>/<path>`). Format:
  `^[a-z][a-z0-9-]{0,31}$`.
- **It is not `knowledgeBases[].id`** in the API's configuration, which is the deployment's own
  handle (`kb` in requests). The two may differ. The API does not check that two knowledge bases
  declare different ids, so keep them unique yourself.
- **Without a valid id the knowledge base is not served**: calls that name it answer `503`, and
  calls that name none leave it out. Other knowledge bases are unaffected.
- **A change counts once it is indexed** (before the first index run, as soon as it is on the
  branch). Writes through the API cannot touch the file.

`GET /conventions` returns the id.

## Settings

The rest of `kb.yaml` says how to work with the content. All of it is optional; what is left out
comes from the API's configuration, then from the default. `impact` has neither: without it, impact
is off.

```yaml
id: my-knowledge-base
contentType: MARKDOWN        # the default
layout: OKF                  # see OKF layout
conventionsPath: README.md   # see Conventions
skillsPath: content/.agents/skills/ # see Skills
# contentRoot: content/      # only without .ok/config.yml content.dir
mirror:
  root: mirror/              # see Mirror
exclude: ["content/drafts/"] # path prefixes never indexed
extensions: [".md"]          # the default
links:
  exclude: ["**/CHANGELOG.md"] # globs: searched, but their links are not recorded, see Links
impact:
  keys: [dependsOn]          # frontmatter keys that name dependencies, see Dependencies
```

- **The content folder** is `content.dir` of `.ok/config.yml`. A repository without OpenKnowledge
  sets `contentRoot` instead. Both set and different is an error.
- **Folders end in `/`**, have no leading `/`, and the content and mirror folders may not lie
  inside one another.
- **Other keys are ignored.** A value that cannot be used (an unknown `layout`, a folder without
  its `/`) fails the index run: the knowledge base goes on serving the last indexed commit, or
  answers `503` when there is none.
- **A change counts once it is indexed**, and that run reads the whole repository again.

## Content

- **Notes are markdown** (`.md`), with optional YAML frontmatter at the top.
- **Any folder structure.** Nothing about folder names is built into the API.
- **Writes land only here**: any `.md` path under the content folder, at any depth, except in the
  *Skills* folder.

## Links

The API reads the links between notes and answers who links where (`GET /documents/links`).

In a link, `/x` means `content/x`. Outside `content/`, use `kb:<kb-id>/<read id>`.

| Written | Points at |
|---|---|
| `/notes/a.md` | `content/notes/a.md` of this knowledge base |
| `../a.md` | the path relative to the note |
| `kb:<kb-id>/<read id>#heading` | that document: another knowledge base, or this one's `mirror/` |
| `https:`, `mailto:` | an external address, never fetched |

- `<kb-id>` is `id` of the target's `kb.yaml`; `<read id>` is the path from the repository root.
- The same rules apply to the frontmatter's `superseded_by` (a path or a list).
- In a mirrored document, `/x` starts at its `mirror/<repo>/` folder, and a relative link may not
  leave that folder.
- Images and links inside code are ignored. Headings after `#` are not checked.
- A document whose path from the repository root matches a `links.exclude` glob has no links
  recorded: for generated files such as changelogs, where every line links a commit or a pull
  request. It is still searched, and links that point at it still count.

## Dependencies (optional)

A mention of another note does not say that this one must be checked when that one changes. A
dependency does: `GET /documents/impact` takes the notes you plan to change and lists every note that
depends on them, directly or through others, also from other knowledge bases. Choose one or more
frontmatter keys for it and name them in `kb.yaml`:

```yaml
impact:
  keys: [dependsOn]
```

```yaml
# frontmatter of a note
dependsOn:
  - ../rules/order-limit.md
  - "[[rules/discount]]"
  - kb:other-kb/content/rules/tax.md
```

- A key holds one value or a list. Each value is a path or a `kb:` link, with the rules of *Links*,
  or a wiki link: the path from the content folder (in a mirrored document from its `mirror/<repo>/`
  folder), `.md` left out or not, `#heading` and `|text` allowed. A wiki link by file name alone finds
  only a note directly in the content folder.
- **Quote a wiki link.** Without quotes, `[[rules/discount]]` is a list inside a list to YAML, and
  the API ignores it like every other value that is not text.
- A dependency is also a link, so `GET /documents/links` shows it, with the origin
  `frontmatter:<key>`, and a mistyped one as missing. A document under `links.exclude` has none.
- The heading is kept but does not count: a dependency is on the whole document.
- Only what is indexed counts: a note on a branch or not pushed yet is not listed.
- **An empty list** (`keys: []`) is for a knowledge base whose notes depend on nothing, but which
  others depend on.

## Conventions: README.md

Assistants read this file before they write (`conventionsPath` in `kb.yaml`, served by
`GET /conventions`). Say:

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
content folder an OKF bundle and set `layout: OKF` in `kb.yaml`. The version is the bundle's own,
`okf_version` in the frontmatter of the content folder's `index.md`; without one the API knows, the
newest rules apply. Files named `index.md` or `log.md`, and anything starting with `.`, inside the
folder are then not indexed.

## Mirror (optional)

A folder of read-only copies of other repositories' docs, so assistants know them without access
to the code. The API only reads it and refuses writes there; something else fills it. One way: a
CI workflow in the knowledge base repo that copies the chosen docs into `mirror/<repo>/`, started
by those repos when their docs change, and nightly as a safety net. Never edit it by hand.

`mirror.root` in `kb.yaml` names the folder. The API ignores `mirror.sources`: a workflow of your
own can keep its list of repositories and git pathspecs there, changelogs included:

```yaml
mirror:
  root: mirror/
  sources:                   # read by your workflow, not by the API
    - repo: my-service
      paths:
        - "README.md"
        - ":(glob)docs/**/*.md"
        - ":(glob)apis/*/README.md"
        - ":(glob)apis/*/CHANGELOG.md"
        - ":(glob)packages/*/CHANGELOG.md"
```

## Skills (optional)

A skill tells an assistant how to work with this knowledge base: a folder holding a `SKILL.md`,
as the [Agent Skills specification](https://agentskills.io/specification) defines it, with any
other files the skill uses beside it. Keep them in one folder and name it in `kb.yaml`:

```yaml
skillsPath: content/.agents/skills/
```

```text
content/.agents/skills/
└── writing-specs/          # the folder's name is the skill's name
    ├── SKILL.md
    └── template.md
```

`SKILL.md` starts with `name` (lowercase letters, digits and single hyphens, equal to the folder's
name) and `description` (what the skill does and when to use it):

```markdown
---
name: writing-specs
description: Write a spec for this knowledge base. Use before adding a file under content/specs/.
---
```

The API serves that folder with `GET /skills` and `GET /skills/file` (see *Skills* in the
[README](../README.md#skills)). It never indexes what is under it and never writes there, so
change a skill in the repository, by commit. A skill that does not fit the rules above is left out,
and the pod log says why (`KB_SKILL_SKIPPED`).

[knowledge-base-mcp](../../../mcp/knowledge-base-mcp/README.md) offers the same skills to MCP clients
that support the Skills extension of MCP.

With `content.dir: content`, the OpenKnowledge editor (0.89.22) shows the skills in these folders:

| Folder | Shown in the editor |
| --- | --- |
| `.claude/skills/` | yes |
| `content/.claude/skills/` | yes |
| `content/.agents/skills/` | yes |
| `.agents/skills/` | no |

A skill created by hand in the editor goes to `content/.agents/skills/` first, then
`content/.claude/skills/`. The editor's auto-sync, when on, commits and pushes a skill in
`content/.agents/skills/` like a note.

## .gitignore

```text
**/.ok/local/
**/.ok/worktrees/
.DS_Store
```
