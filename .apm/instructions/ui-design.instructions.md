---
description: "How the React UIs look and are put together: Mantine components, ui-kit's shell and theme, which button to use, colours, spacing, layout. Use when writing or reviewing a component, a page or a stylesheet of a UI or of packages/ui-kit."
applyTo: "ui/**/*.{tsx,css},packages/ui-kit/**/*.{tsx,css}"
---

# UI design

The UIs look like one family because they take their parts from the same two places, and in this order:

1. **[Mantine](https://mantine.dev) (`@mantine/core`)** for buttons, fields, menus, dialogs, badges and spacing. Look for
   the component there before you write one, and read its current docs. Import it directly, never through a wrapper.
2. **`@radoslavirha/ui-kit`** for how a page is put together: `UiProvider`, `AppShell`, `SignIn`, `SignInButton`, `ConfigError`,
   `ApiStatusBanner`, `StatusBar`. What a second UI needs moves there, never a copy.

## Rules

- **Layout:** every app renders inside `UiProvider` and `AppShell`. `layout="scroll"` (the default) for forms and lists,
  `layout="fill"` for a canvas or a map that takes the whole window.
- **Buttons:** the default `Button` for the one main action of a page, `variant="default"` for the others, `color="red"`
  for what deletes, `size="xs"` in toolbars and panels.
- **What deletes asks first,** in a `Modal` whose Cancel has the focus.
- **Colours, sizes and spacing** come from Mantine's props and variables, never a literal. An app's `styles.css` holds only
  what props cannot say.
- **In CSS use only variables that Mantine switches with the theme:** `--mantine-color-body`, `-text`, `-bright`,
  `-dimmed`, `-default`, `-default-border`, `-default-hover`. No `prefers-color-scheme` and no `light-dark()`: the reader
  can choose another theme than the system's.
- **What is drawn without CSS** (canvas, diagrams) gets the theme from `useComputedColorScheme`.
- **Settings of the app** go into the `settings` slot of `AppShell`, which shows them in the menu of the cog. A switch of
  one view stays on its page.
- **`session` of `AppShell`** is passed for as long as someone is signed in, also when their name is not known.

## Before calling it done

- Look at the change in light and in dark, and at 375 px width. Nothing scrolls sideways and no text is cut off.
- Text has a contrast of at least 4.5. `ui-kit`'s theme sees to it for Mantine's defaults; indigo text on
  `variant="light"` falls below it on hover, `color="gray"` does not.
