---
description: "How the shared packages may depend on each other: direction, re-exports, peers, build tools. Use when adding or changing a dependency, an import or an export of a package, or a package.json."
applyTo: "{apis,mcp,packages,ui}/*/package.json,packages/*/src/**/*.{ts,tsx}"
---

# Relations between packages

1. **One direction:** app → `tsed-x` → its core `x`. A core never imports a `tsed-` package, and a `tsed-` package does not
   reach past its core. An app may use a core directly.
2. **Depend on a package only for what it does.** For a name, a type or a state, the owner answers the question, or the app
   passes the value in.
3. **No re-export of what another package owns.** Only `tsed-x` re-exports its own core.
4. **What must exist once in a process is a peer, never also a dependency:** Ts.ED, React, the logger. This is about
   packages: an app lists them as dependencies.
5. **Build tools are `devDependencies`.**

Some packages still break these rules. They are fixed one by one and are no model for new code.
