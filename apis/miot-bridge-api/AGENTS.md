# Instructions

What the API does, its topics and payloads: [README.md](./README.md). How to run it, and what surprises at run time (one
replica, polling, notifications): [DEVELOPMENT.md](./DEVELOPMENT.md).

- **REST and MQTT accept and return the same payload** for the same command. UDP is only for the devices, never a way in.
- **The stamp of a device is never stored.** It goes stale the moment it is written, so a new instance from
  `MiotDeviceRegistry` does a handshake with its first command. The protocol and its traps are in
  [`packages/miot-device`](../../packages/miot-device/README.md#traps). That package has no OpenTelemetry dependency: the
  app traces it in `src/otel/miotTracing.ts`.
- `models/miot-spec-v2/` is the raw device spec, `models/simplified-miot-spec/` the map the API works with. Its keys are
  parts of the `type` strings (`vacuum:status`), and `siid` in it is the `iid` of the service, `piid` and `aiid` the `iid`
  of the property and the action.
- `src/cli.ts` imports only what the command needs ([why](https://github.com/radoslavirha/toolkit-hub/blob/main/tsed/migrations/README.md)).
  `cli.spec.ts` enforces it.
- `MongoMigrationsService` has no index reconciler: the server still builds the indexes with `autoIndex`.
- Tests replace the MQTT client with `{ token: MqttClientProvider, use: null }`. The controller specs need Docker, because
  they start a real MongoDB.
- Repositories return `null`, not `undefined`, for a missing document. A service converts it where its callers expect
  `undefined`.
