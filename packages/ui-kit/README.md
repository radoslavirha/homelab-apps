---
type: component
component: "@radoslavirha/ui-kit"
description: "Look of the browser apps: the page shell, status messages and the shared stylesheet."
tags: [ui]
---

# @radoslavirha/ui-kit

What the browser apps look like: page shell, status messages, stylesheet. It holds no logic; loading the
configuration and deciding whether an API answers is [`@radoslavirha/ui-runtime`](../ui-runtime/README.md).

The package has no build output. It exports its TypeScript source, and the app's Vite compiles it.

## Styles

```ts
import '@radoslavirha/ui-kit/styles.css';
import './styles.css';
```

- **Import it before the app's own stylesheet,** so that the app can override it.
- **It is global:** it removes the margin and padding of every element and styles `body` and `a`. Rendered
  content, such as markdown, needs its spacing back from the app.
- **It loads its fonts from Google.** Without internet access the system fonts are used.
- **Dark is the default,** light applies when the system asks for it. Take colours from the CSS variables, or
  they are wrong in one of the two.

## Components

```tsx
import { ApiStatusBanner, AppShell } from '@radoslavirha/ui-kit';

<AppShell headerLeft={<span className="app-logo">My app</span>}>
    <ApiStatusBanner status={status} serviceName="My API" />
    {children}
</AppShell>
```

- **`ApiStatusBanner`** takes the `status` of `useApiStatus()` and shows nothing while it is `ok`. It never
  shows a URL, a status code or a response, because the screen may be a wall display or end up in a photo.
  Log those instead.
- **`StatusBar`** shows one message. With `ok` it fades out by itself after a few seconds and comes back
  when the message or the status changes.
