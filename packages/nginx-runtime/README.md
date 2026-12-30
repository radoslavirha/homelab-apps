---
type: component
component: "@radoslavirha/nginx-runtime"
description: "Shared nginx files for the images of the browser apps: the health probe endpoint, the security headers, a runtime config guard and the base path hook."
tags: [ui, health, deployment]
---

# @radoslavirha/nginx-runtime

Shared nginx files for the images of the browser apps. Ships **no JavaScript**: a `Dockerfile` copies
the files into an image, nothing imports them.

| File | Purpose |
| --- | --- |
| `conf.d/healthz.conf` | The `/healthz` probe endpoint. `include` it from every nginx config. |
| `conf.d/security-headers.conf` | `X-Content-Type-Options`, `Referrer-Policy` and a `frame-ancestors` policy on every answer. `include` it in the `server` block. |
| `docker-entrypoint.d/05-validate-runtime-config.sh` | Stops the start when `config.json` is missing or is no JSON. |
| `docker-entrypoint.d/10-normalize-base-path.envsh` | Takes the slash off the end of `NGINX_BASE_PATH`, so that `/`, `/my-app` and `/my-app/` all work. |

## Usage

In the stage that every UI image starts from, on top of the official `nginx` image:

```dockerfile
COPY packages/nginx-runtime/conf.d/ /etc/nginx/snippets/
COPY --chmod=755 packages/nginx-runtime/docker-entrypoint.d/ /docker-entrypoint.d/
```

The image needs `jq` (`apk add --no-cache jq=<pinned>`). The entrypoint of the `nginx` image runs the
hooks, and skips one that is not executable.

In the app's `nginx.conf` **and** `nginx.conf.template`, inside `server { … }`:

```nginx
    include /etc/nginx/snippets/healthz.conf;
    include /etc/nginx/snippets/security-headers.conf;
```

Both files, so a bare `docker run` behaves like production. Put it above any
`${NGINX_BASE_PATH}` locations for readability — `location =` wins regardless of
position, but a reader should not have to know that.

A template writes `${NGINX_BASE_PATH}/` where it means the root of the app: the value never ends in a
slash, and is empty for an app at the root.

`security-headers.conf` sets `add_header_inherit merge`, so a `location` with an `add_header` of its
own (`Cache-Control`) still sends the shared ones. That needs nginx 1.29.3 or newer. No page may show
a UI in a frame: an app that has to be embedded needs another `frame-ancestors`.

`healthz.conf` is a `location` block and cannot carry `listen` directives —
those belong to the enclosing `server` block, which this package does not
own. Every consuming `nginx.conf` and `nginx.conf.template` must declare both
an IPv4 and an IPv6 listener itself:

```nginx
    listen 80 default_server;
    listen [::]:80 default_server;
```

(substitute the app's actual port, e.g. `8080` for an image that runs as a non-root user).
Without the IPv6 line, `localhost` and `[::1]` fail inside the container even
though the app answers fine on IPv4.

## What this package does *not* do

**It does not validate the config against a schema.** The validator of
[`@radoslavirha/ui-runtime`](../ui-runtime/README.md) does, with the app's own Zod schema and before
the container starts.

The split is deliberate: schema rules live in one place, shared with the browser, and this package
stays reusable by any UI regardless of what its config looks like. If you find yourself adding
app-specific checks to a hook, stop — that is the duplication the design exists to avoid.

## In another repository

There the files come out of `node_modules`:

1. The UI has the package as a development dependency.
2. `.dockerignore` keeps `node_modules` out of the build context, so the `Dockerfile` copies from the
   stage that ran the install:

   ```dockerfile
   COPY --from=deps /usr/src/app/ui/my-app/node_modules/@radoslavirha/nginx-runtime/conf.d/ /etc/nginx/snippets/
   COPY --from=deps --chmod=755 /usr/src/app/ui/my-app/node_modules/@radoslavirha/nginx-runtime/docker-entrypoint.d/ /docker-entrypoint.d/
   ```

3. A spec that starts nginx with the app's template mounts the snippets and hooks from `node_modules` too.

## Testing

`pnpm run test:docker` builds a scratch nginx image with the hooks and snippets and
asserts what they do. Requires Docker; not part of `pnpm run test`,
which must stay runnable without a daemon.
