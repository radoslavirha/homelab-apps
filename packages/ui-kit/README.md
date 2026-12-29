---
type: component
component: "@radoslavirha/ui-kit"
description: "Look of the browser apps on top of Mantine: theme, page shell with the settings menu, sign-in and error pages, status messages."
tags: [ui]
---

# @radoslavirha/ui-kit

What the browser apps share on top of [Mantine](https://mantine.dev): the theme, and how a page is put together. Buttons,
fields and dialogs are not here: an app imports them from `@mantine/core`. It holds no logic either; loading the
configuration and deciding whether an API answers is [`@radoslavirha/ui-runtime`](../ui-runtime/README.md).

The package has no build output. It exports its TypeScript source, and the app's Vite compiles it.

## Usage

```tsx
import { ApiStatusBanner, AppShell, UiProvider } from '@radoslavirha/ui-kit';

<UiProvider>
    <AppShell
        headerLeft="My app"
        session={signedIn ? { userName, onLogout } : undefined}
    >
        <ApiStatusBanner status={status} serviceName="My API" />
        {children}
    </AppShell>
</UiProvider>
```

- **`UiProvider`** goes around everything, `ConfigError` included. It brings Mantine's stylesheet: import the app's own
  stylesheet after it.
- **`AppShell`** draws the header, with one cog at its right end: who is signed in, the app's own settings, the theme and
  **Log out**. Name and Log out depend on `session` alone, so leave it out on a sign-in page and in an app without a login.
  Without a `userName` the menu says "Signed in". When `onLogout` rejects, the shell says above the page that the sign-in
  service could not be reached.
- **`SignIn`** is the page for a visitor who is not signed in. Put a **`SignInButton`** into it: it calls `onSignIn` and
  shows a message when that rejects. An app with a form of its own puts the form there instead.
- **`layout="fill"`** makes the page as tall as the window and lays it out in a column, for a canvas or a map.
- **`ConfigError`** stands in for the app when `config.json` cannot be used. The advice below the message comes from the
  app: pass `RuntimeConfigError.hintFor(error)` of `ui-runtime` as `hint`. Without it the page only says that the error was
  unexpected.
- **`ApiStatusBanner`** takes the `status` of `useApiStatus()` and shows nothing while it is `ok`. It never
  shows a URL, a status code or a response, because the screen may be a wall display or end up in a photo.
  Log those instead. It names its states itself: one that is new in `ui-runtime` needs a text here first, and until then the
  app does not type-check.
- **`StatusBar`** shows one message. With `ok` it fades out by itself after a few seconds and comes back
  when the message or the status changes.

## Theme

- **The reader chooses** System, Light or Dark, and the browser remembers it under the key `ui.theme`. UIs under one host
  share the choice.
- **Each `index.html` repeats the key** in an inline script that sets the theme before the first paint. The app renders only
  after it has loaded `config.json`, which is too late. Change both together.
- **Where the colours differ from Mantine's defaults, it is for a contrast of 4.5.** Mantine's grey text, placeholders, filled
  buttons and error red stay below that.

## In specs

Render inside the provider with `env="test"`. It switches off Mantine's transitions and portals, which do not work in jsdom:

```tsx
render(<UiProvider env="test"><App /></UiProvider>);
```
