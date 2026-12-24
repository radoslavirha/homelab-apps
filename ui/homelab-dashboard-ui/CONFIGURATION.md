# homelab-dashboard-ui — configuration

<!-- Generated from the configuration schema. Do not edit by hand. -->

The browser loads `config.json` from the server that serves the app, before the app starts. The
validating container reads the same file with the same schema when the pod starts, and an invalid file
stops the pod there.

Everyone who can open the app can read the file, so it never holds a secret.

## Sections

| Section | Required | Description |
| --- | --- | --- |
| [`title`](#title) |  | Title of the browser tab and of the page header. `Homelab dashboard` when left out. |
| [`unifi`](#unifi) | yes | Which part of the UniFi controller is read. Its address and API key are environment variables of the server and never belong in this file. |
| [`serverPattern`](#serverpattern) | yes | Regular expression (JavaScript, case-insensitive) that recognises the DNS record of a server. Capture group 1 is the number of the server, and a pattern without a group is refused. Example: `^server(\d+)\.example\.com$`. |
| [`scheme`](#scheme) |  | Scheme of the tile URLs. |
| [`exclude`](#exclude) |  | Hostnames that get no tile. The full DNS name, case-insensitive. |
| [`paths`](#paths) |  | Path to append to the URL of a tile, by full hostname or by its first label, case-insensitive. Example: `{ "traefik": "/dashboard" }`. |

## Minimal example

Only the required keys, with placeholder values. Everything else falls back to its default.

```json
{
  "unifi": {},
  "serverPattern": "<string>"
}
```

## title

Title of the browser tab and of the page header. `Homelab dashboard` when left out.

Optional.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | string |  |  | Title of the browser tab and of the page header. `Homelab dashboard` when left out. |

## unifi

Which part of the UniFi controller is read. Its address and API key are environment variables of the server and never belong in this file.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `unifi.site` | string (non-empty) |  | `"default"` | Name of the UniFi site whose DNS records are shown. Letters, digits, `-` and `_` only: the proxy answers 404 for any other name. A path segment of the controller's API, not a secret. |

## serverPattern

Regular expression (JavaScript, case-insensitive) that recognises the DNS record of a server. Capture group 1 is the number of the server, and a pattern without a group is refused. Example: `^server(\d+)\.example\.com$`.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `serverPattern` | string | yes |  | Regular expression (JavaScript, case-insensitive) that recognises the DNS record of a server. Capture group 1 is the number of the server, and a pattern without a group is refused. Example: `^server(\d+)\.example\.com$`. |

## scheme

Scheme of the tile URLs.

Optional. Default `"http"`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `scheme` | `"http"` \| `"https"` |  | `"http"` | Scheme of the tile URLs. |

## exclude

Hostnames that get no tile. The full DNS name, case-insensitive.

Optional. Default `[]`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `exclude` | array of string |  | `[]` | Hostnames that get no tile. The full DNS name, case-insensitive. |

## paths

Path to append to the URL of a tile, by full hostname or by its first label, case-insensitive. Example: `{ "traefik": "/dashboard" }`.

Optional. Default `{}`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `paths` | map of name → string |  | `{}` | Path to append to the URL of a tile, by full hostname or by its first label, case-insensitive. Example: `{ "traefik": "/dashboard" }`. |
