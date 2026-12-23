---
type: component
component: "@radoslavirha/miot-device"
description: "Client for one Xiaomi MIoT device on the local network: handshake, encrypted UDP packets, reading and writing properties, calling actions."
tags: [miot]
---

# @radoslavirha/miot-device

Talks to one Xiaomi MIoT device over UDP on the local network, given its address and token. It knows no
models: which `siid`, `piid` and `aiid` a device has is the caller's to find out, and
[`miot-bridge-api`](../../apis/miot-bridge-api/README.md) does that from miot-spec.org.

## Use

```ts
import { MiotDevice } from '@radoslavirha/miot-device';

const device = new MiotDevice({ address: '192.0.2.10', token: '<32 hex characters>' });

await device.connect();
const value = await device.getProperty(2, 1);
await device.setProperty(2, 1, 0);
await device.callAction(2, 1);
```

- **Keep one instance per device.** It holds the device's clock, and its commands run one after the
  other. A second instance for the same device does not see that queue.
- **`connect()` is needed only while the device id is unknown.** With `deviceId` in the options the first
  command does the handshake itself.
- **`discover()` does not wait for the queue.** It answers with the device's id and needs no valid token,
  so an answer does not prove that the token is right.

## Errors

A failed exchange throws a `MiotError`. Its `kind` says whether the device stayed silent, refused, or the
exchange itself broke, and `code` is the device's own reason. Test with `MiotError.is(error)`, not
`instanceof`, which fails when two copies of the package are loaded.

`getProperties()` does not throw when the device refuses single properties: each result carries its `code`,
and 0 is success.

## Traps

- **The stamp in a packet is the device's uptime in seconds, not a counter.** A packet with a stamp behind
  the device's clock is dropped without an answer, so it looks like a device that is offline, or it is
  answered with an error, so it looks like a refusal. `DeviceClock` derives the stamp from the last one the
  device reported.
- **The timeout is fixed at 10 seconds** per packet and per handshake.
- **A failed command is sent once more, after a new handshake, writes and actions too.** An action whose
  answer got lost can therefore run twice, and a refusal costs a second round trip before it is thrown.
  Refusals are repeated on purpose, because one can come from a stale stamp: do not exempt them.
  `stampRefreshed` on the error says that this happened. Only a command that began with a handshake of its
  own is not repeated.
- **`getProperties()` sends one packet per property.** The protocol allows several in one, but a device
  answered such reads with old values while a single read had the new one. Do not bring batching back
  without a test on a real device.
- **No telemetry dependency, on purpose.** The package takes a logger; the app wraps the calls in spans,
  because only the app knows which device it addresses.
