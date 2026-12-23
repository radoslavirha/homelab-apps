# miot-bridge-api — DEVELOPMENT

What the API does and how to call it: [README.md](./README.md). Every configuration key:
[CONFIGURATION.md](./CONFIGURATION.md).

## Run locally

Once per machine, pnpm needs the registry token: [Getting started](../../docs/README.md#getting-started).

```bash
# 1. In the repository root. .env holds NODE_AUTH_TOKEN for GitHub Packages.
set -a && . ./.env && set +a
pnpm install

# 2. The shared packages the API imports. Again after a change in packages/.
pnpm --filter="miot-bridge-api^..." build

# 3. Any local MongoDB works.
docker run -d --name miot-mongo -p 27017:27017 mongo:8

# 4. Reads config/localhost.json (see below) and restarts on a change.
pnpm --filter=miot-bridge-api start
```

`config/localhost.json` is gitignored, so a fresh clone has none and the API refuses to start. Write it
from [CONFIGURATION.md](./CONFIGURATION.md). Swagger UI is then served on `server.httpPort`.

- `mongodb` has to be enabled: it is the only storage, and a disabled block fails at boot.
- `mqtt` may stay disabled; commands then arrive over HTTP only and no notification leaves.
- `polling` may stay disabled too: without it no property is read on its own.

## Test

```bash
pnpm --filter=miot-bridge-api test
```

Docker has to run: the controller specs start their own MongoDB.

## What surprises, and why

- **One replica only.** The poller keeps subscriptions, last values and back-off counters in memory. A
  second pod would poll every device again and publish every change twice.
- **A subscription changed in the database alone is not polled.** The poller reads subscriptions once at
  start; after that the REST handlers update storage and memory together, so that a tick needs no
  database read.
- **A silent device is not polled every tick.** After `polling.maxErrorCount` failures in a row it is
  skipped for `polling.errorSkipCycles` ticks. A call to a dead device waits out the full timeout.
- **Notifications wait while the broker is away.** `NotificationDispatchService` holds its queue back
  until the client is connected again, because mqtt.js would keep the messages and send them in one burst,
  and Loxone would process only the last. The queue is lost at shutdown; the next pod publishes every
  subscribed property on its first read.
- **A command that times out is often a stale stamp, not a dead device.** Packets, stamp and handshake
  live in [`packages/miot-device`](../../packages/miot-device/README.md), which has no telemetry; the app traces
  the calls in `src/otel/miotTracing.ts`.
