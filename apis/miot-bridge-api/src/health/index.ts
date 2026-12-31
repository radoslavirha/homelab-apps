// Importing this barrel is what registers the checks — the @Injectable({ type:
// HEALTH_CHECKS }) decorators run on module load. Server.ts imports it for that side
// effect, as it does with ./providers.
//
// MongoHealthCheck is shared. It has a subpath of its own because the main entry of
// @radoslavirha/tsed-mongoose does not load it: re-exporting it here is what pulls it
// into this app's DI container.
export { MongoHealthCheck } from '@radoslavirha/tsed-mongoose/health';
export * from './MqttHealthCheck.js';
